import {after, test} from 'node:test'
import assert from 'node:assert/strict'
import {onRequest as waitlist} from '../functions/api/waitlist/index.js'
import {onRequest as config} from '../functions/api/waitlist/config.js'
import {onRequest as admin} from '../functions/api/admin/[action].js'
import {fctState, normalizePhone} from '../functions/_lib/registration.js'
import {createDatabase} from './database-fixture.mjs'

const origin = 'https://lotu.example'
const env = {
  SITE_ORIGIN: origin, SUPABASE_URL: 'https://database.example',
  SUPABASE_SECRET_KEY: 'sb_secret_fixture', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  ADMIN_ALLOWED_EMAILS: ' Approved@example.org ', RATE_LIMIT_SECRET: 'fictional-test-key-not-used-externally',
  WAITLIST_OPEN: 'true', PRIVACY_NOTICE_VERSION: 'fixture-v1',
  TURNSTILE_SECRET_KEY: 'fixture-secret', TURNSTILE_SITE_KEY: 'fixture-public-key'
}
const db = await createDatabase()
after(() => db.close())
const USER = '11000000-0000-0000-0000-000000000001'
const SESSION = '22000000-0000-0000-0000-000000000001'
function token(expires = 60) {
  const data = Buffer.from(JSON.stringify({exp: Date.now() / 1000 + expires | 0, session_id: SESSION})).toString('base64url')
  return 'fixture.' + data + '.signature'
}
let verifiedEmail = 'approved@example.org'
let turnstileValid = true
let upstreamDown = false
let verifiedHostname = 'lotu.example'
let verifyCalls = 0
let rpcCalls = 0
let identityCalls = 0
const originalFetch = globalThis.fetch
after(() => { globalThis.fetch = originalFetch })
globalThis.fetch = async (url, options) => {
  if (upstreamDown) throw new Error('fixture network outage')
  const {pathname} = new URL(url)
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body
  if (pathname === '/turnstile/v0/siteverify') {
    verifyCalls++
    return Response.json(turnstileValid ? {success: true, action: 'waitlist', hostname: verifiedHostname}
      : {success: false, 'error-codes': ['invalid-input-response']})
  }
  if (pathname.startsWith('/auth/')) {
    assert.equal(options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY)
    if (pathname.endsWith('/token')) {
      if (body.password !== 'fixture-password') return new Response(null, {status: 400})
      await db.query('insert into auth.sessions values ($1,$2,null) on conflict do nothing', [SESSION, USER])
      return Response.json({access_token: token()})
    }
    if (pathname.endsWith('/logout')) {
      await db.query('delete from auth.sessions where id=$1', [SESSION])
      return new Response(null, {status: 204})
    }
    identityCalls++
    return Response.json({id: USER, email: verifiedEmail, email_confirmed_at: '2026-12-17'})
  }
  assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY)
  assert.equal(options.headers.Authorization, undefined)
  if (pathname === '/rest/v1/waitlist_registrations') {
    try {
      const keys = Object.keys(body)
      await db.query('insert into public.waitlist_registrations (' + keys.join(',') + ') values ('
        + keys.map((_, index) => '$' + (index + 1)).join(',') + ')', Object.values(body))
      return new Response(null, {status: 201})
    } catch (error) { return Response.json({code: error.code, message: 'private'}, {status: error.code === '23505' ? 409 : 400}) }
  }
  rpcCalls++
  const functions = {
    lotu_take_rate_slot: 'select public.lotu_take_rate_slot($1,$2) as result',
    lotu_registrations: 'select public.lotu_registrations($1,$2,$3) as result',
    lotu_summary: 'select public.lotu_summary($1,$2) as result',
    lotu_admin_session_active: 'select public.lotu_admin_session_active($1,$2) as result'
  }
  const result = await db.query(functions[pathname.split('/').pop()], Object.values(body))
  return Response.json(result.rows[0].result)
}

function context(path, {method = 'GET', body, cookie, site = origin, ip = '192.0.2.10', headers = {}, settings = env} = {}) {
  return {
    env: settings,
    params: {action: path.split('/').pop().split('?')[0]},
    request: new Request(origin + path, {
      method,
      headers: {Origin: site, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip,
        ...(cookie && {Cookie: cookie}), ...headers},
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  }
}

const base = {role: 'consumer', full_name: ' Ada Example ', phone_e164: '080 1234-5678', city_area: 'Abuja',
  email_lower: ' Ada@Example.org ', privacy_acknowledged: true, turnstile_token: 'fixture-token', website: ''}
const submit = (body, options) => waitlist(context('/api/waitlist', {method: 'POST', body, ...options}))
const report = (action, options) => admin(context('/api/admin/' + action, options))

test('configuration closes safely and exposes only the site key', async () => {
  assert.deepEqual(await config(context('/api/waitlist/config')).json(), {open: true, siteKey: env.TURNSTILE_SITE_KEY})
  const settings = {...env, TURNSTILE_SITE_KEY: '1x00000000000000000000AA'}
  assert.deepEqual(await config(context('/api/waitlist/config', {settings})).json(), {open: false, state: 'unavailable'})
  assert.deepEqual(await config(context('/api/waitlist/config', {settings: {...env, WAITLIST_OPEN: 'false'}})).json(),
    {open: false, state: 'closed'})
  assert.deepEqual(await config(context('/api/waitlist/config', {settings: {...env, SITE_ORIGIN: 'https://wrong.example'}})).json(),
    {open: false, state: 'unavailable'})
  assert.equal((await submit(base, {settings: {...env, PRIVACY_NOTICE_VERSION: ''}})).status, 503)
})

test('public config stays unavailable and submissions fail closed with incomplete runtime bindings', async () => {
  const invalidBindings = {
    WAITLIST_OPEN: undefined,
    SITE_ORIGIN: origin + '/path',
    SUPABASE_URL: 'https://database.example/rest/v1',
    SUPABASE_SECRET_KEY: '',
    TURNSTILE_SITE_KEY: '',
    TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
    RATE_LIMIT_SECRET: 'too-short',
    PRIVACY_NOTICE_VERSION: 'invalid version'
  }
  const before = [verifyCalls, rpcCalls, identityCalls]
  for (const [key, value] of Object.entries(invalidBindings)) {
    const settings = {...env, [key]: value}
    const response = config(context('/api/waitlist/config', {settings}))
    assert.equal(response.status, 200, key)
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
    assert.deepEqual(await response.json(), {open: false, state: 'unavailable'}, key)
    assert.equal((await submit(base, {settings})).status, 503, key)
  }
  assert.deepEqual([verifyCalls, rpcCalls, identityCalls], before)
})

test('availability accepts explicit JSON booleans and rejects ambiguous flags', async () => {
  for (const [flag, expected] of [
    [true, {open: true, siteKey: env.TURNSTILE_SITE_KEY}],
    [false, {open: false, state: 'closed'}],
    [1, {open: false, state: 'unavailable'}],
    ['yes', {open: false, state: 'unavailable'}]
  ]) {
    const settings = {...env, WAITLIST_OPEN: flag}
    assert.deepEqual(await config(context('/api/waitlist/config', {settings})).json(), expected)
  }
})

test('only loopback logs failed check labels and never their values', async t => {
  const warn = t.mock.method(console, 'warn', () => {})
  const settings = {...env, SITE_ORIGIN: 'https://different.example', RATE_LIMIT_SECRET: 'sensitive'}
  const ctx = context('/api/waitlist/config', {settings})
  const unavailable = {open: false, state: 'unavailable'}
  assert.deepEqual(await config(ctx).json(), unavailable)
  assert.equal(warn.mock.callCount(), 0)
  ctx.request = new Request('http://127.0.0.1:8788/api/waitlist/config')
  assert.deepEqual(await config(ctx).json(), unavailable)
  assert.deepEqual(warn.mock.calls.map(call => call.arguments), [
    ['[waitlist] RATE_LIMIT_SECRET missing or too short, SITE_ORIGIN differs from request origin']
  ])
})

test('validates origin, phone, size, consent, role fields, and honeypot', async () => {
  const before = verifyCalls
  assert.equal(normalizePhone('234 (801) 234-5678'), '+2348012345678')
  assert.equal(normalizePhone('+23408012345678'), null)
  assert.equal((await submit(base, {site: 'https://other.example'})).status, 403)
  assert.equal((await submit({...base, full_name: 'X'.repeat(8500)})).status, 413)
  for (const body of [
    {...base, full_name: ' '}, {...base, phone_e164: '08012'}, {...base, website: 'bot'},
    {...base, privacy_acknowledged: false}, {...base, role: 'business_provider'},
    {...base, role: 'repairman', primary_trade: 'carpentry', years_experience: 71}
  ]) assert.equal((await submit(body)).status, 400)
  assert.equal(verifyCalls, before)
})

test('rejects wrong Turnstile host, bad token and unavailable upstream', async () => {
  verifiedHostname = 'other.example'
  assert.equal((await submit(base)).status, 400)
  verifiedHostname = 'lotu.example'
  turnstileValid = false
  assert.equal((await submit(base)).status, 400)
  turnstileValid = true
  upstreamDown = true
  assert.equal((await submit(base)).status, 503)
  upstreamDown = false
})

test('persists all roles, normalizes contacts and rejects concurrent duplicates', async () => {
  const first = await Promise.all([submit(base), submit(base)])
  assert.deepEqual(first.map(response => response.status).sort(), [201, 409])
  assert.equal((await first.find(response => response.status === 201).json()).code, 'registered')
  const duplicate = await submit({...base, phone_e164: '08112345678'})
  assert.equal(duplicate.status, 409)
  assert.equal(JSON.stringify(await duplicate.json()).includes('private'), false)
  assert.equal((await submit({...base, role: 'business_provider', business_name: 'Shop', service_type: 'Salon'})).status, 201)
  assert.equal((await submit({...base, role: 'repairman', primary_trade: 'plumbing', years_experience: 0, email_lower: ''})).status, 201)
  const {rows} = await db.query('select * from public.waitlist_registrations order by role')
  assert.equal(rows.length, 3)
  assert(rows.every(row => row.phone_e164 === '+2348012345678' && row.full_name === 'Ada Example' && row.consented_at && !row.marketing_opt_in))
  assert(rows.every(row => row.state_or_fct === null && row.fct_area === null))
  assert.equal(rows[0].email_lower, 'ada@example.org')
  assert.equal(rows[2].email_lower, null)
  assert.equal(rows[2].years_experience, 0)
})

test('atomic rate limiting rejects submissions beyond the window allowance', async () => {
  const outcomes = await Promise.all(Array.from({length: 11}, () => submit(base, {ip: '192.0.2.20'})))
  assert.equal(outcomes.filter(response => response.status === 429).length, 1)
})

test('anon and authenticated database roles cannot read, write or execute private RPCs', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role)
    try {
      for (const sql of [
        'select * from public.waitlist_registrations',
        'insert into public.waitlist_registrations default values',
        "select public.lotu_summary('{}', 7)",
        "select public.lotu_registrations('{}', 25, 0)",
        "select public.lotu_take_rate_slot('x', 100)",
        "select public.lotu_admin_session_active(null, null)"
      ]) await assert.rejects(db.query(sql), {code: '42501'})
    } finally { await db.exec('reset role') }
  }
})

test('rejects guest, expired and non-allowlisted admin requests', async () => {
  const before = rpcCalls
  for (const action of ['session', 'summary', 'registrations', 'export']) {
    const response = await report(action)
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
  }
  assert.equal((await report('summary', {cookie: '__Host-lotu-admin=' + token(-10)})).status, 401)
  assert.equal(rpcCalls, before)
  verifiedEmail = 'other@example.org'
  assert.equal((await report('summary', {cookie: '__Host-lotu-admin=' + token()})).status, 403)
  verifiedEmail = 'approved@example.org'
  assert.equal((await report('login', {method: 'POST', site: 'https://other.example', body: {}})).status, 403)
  assert.equal((await report('login', {method: 'POST', body: {email: verifiedEmail, password: 'wrong'}})).status, 401)
})

test('malformed session payloads are rejected as unauthenticated', async () => {
  const {requireAdmin} = await import('../functions/_lib/admin-auth.js')
  for (const payload of ['null', '[]', 'false', '{"exp":"9999999999"}', 'malformed-json']) {
    const cookie = '__Host-lotu-admin=fixture.' + Buffer.from(payload).toString('base64url') + '.signature'
    const result = await requireAdmin(context('/admin/', {cookie}))
    assert.equal(result.error.status, 401)
    assert.equal((await report('summary', {cookie})).status, 401)
  }
})

test('admin login, WAT summary, filtered search, CSV and logout', async () => {
  const response = await report('login', {method: 'POST', body: {email: verifiedEmail, password: 'fixture-password'}})
  assert.equal(response.status, 200)
  const setCookie = response.headers.get('Set-Cookie')
  assert.match(setCookie, /__Host-lotu-admin=.*; Path=\/; Max-Age=\d+; HttpOnly; SameSite=Strict; Secure/)
  assert.deepEqual(await response.json(), {ok: true})
  const cookie = setCookie.split(';')[0]
  await db.exec("update public.waitlist_registrations set created_at = '2026-12-16T23:30:00Z'")
  await db.exec("update public.waitlist_registrations set full_name = '=Example' where role = 'consumer'")
  const before = identityCalls
  assert.equal((await report('session', {cookie})).status, 200)
  const summary = await (await report('summary?from=2026-12-17&through=2026-12-17', {cookie})).json()
  assert.equal(summary.total, 3)
  assert.deepEqual(summary.roles, {consumer: 1, business_provider: 1, repairman: 1})
  assert.deepEqual(summary.locations, [{area: 'abuja', total: 3}])
  assert.equal(summary.trend.length, 7)
  const filtered = {cookie, headers: {'X-Lotu-Filters': encodeURIComponent(JSON.stringify({search: '=example', location: 'ABU'}))}}
  const rows = await (await report('registrations?role=consumer&page=1', filtered)).json()
  assert.equal(rows.total, 1)
  assert.equal(rows.pageSize, 25)
  assert.equal((await (await report('registrations?role=consumer&page=2', filtered)).json()).rows.length, 0)
  const csv = await report('export', filtered)
  assert.match(csv.headers.get('Content-Disposition'), /^attachment/)
  assert.match(await csv.text(), /" '=Example"|"'=Example"/)
  assert(identityCalls >= before + 5)
  assert.equal((await report('logout', {method: 'POST', site: 'https://other.example', cookie})).status, 403)
  const logoff = await report('logout', {method: 'POST', cookie})
  assert.equal(logoff.status, 200)
  assert.match(logoff.headers.get('Set-Cookie'), /Max-Age=0/)
  assert.equal((await report('export', {cookie})).status, 401)
})

test('availability configuration tolerates surrounding whitespace and trailing slashes', async () => {
  const padded = {
    ...env,
    WAITLIST_OPEN: ' true ',
    SITE_ORIGIN: ' ' + origin + '/ ',
    SUPABASE_URL: ' https://database.example/ ',
    SUPABASE_SECRET_KEY: ' ' + env.SUPABASE_SECRET_KEY + ' ',
    SUPABASE_PUBLISHABLE_KEY: ' ' + env.SUPABASE_PUBLISHABLE_KEY + ' ',
    PRIVACY_NOTICE_VERSION: ' fixture-v1 ',
    TURNSTILE_SITE_KEY: ' ' + env.TURNSTILE_SITE_KEY + ' ',
    TURNSTILE_SECRET_KEY: ' ' + env.TURNSTILE_SECRET_KEY + ' ',
    RATE_LIMIT_SECRET: ' ' + env.RATE_LIMIT_SECRET + ' '
  }
  const response = config(context('/api/waitlist/config', {settings: padded}))
  assert.equal(response.status, 200)
  assert.match(response.headers.get('Content-Type'), /^application\/json/)
  assert.deepEqual(await response.json(), {open: true, siteKey: env.TURNSTILE_SITE_KEY})
  const created = await submit({
    ...base, full_name: 'Kemi Padded', phone_e164: '08099998888', email_lower: 'kemi@example.org'
  }, {settings: padded})
  assert.equal(created.status, 201)
})

test('availability endpoint rejects other methods and keeps JSON states distinct', async () => {
  const post = await config(context('/api/waitlist/config', {method: 'POST'}))
  assert.equal(post.status, 405)
  assert.match(post.headers.get('Content-Type'), /^application\/json/)
  assert.equal((await post.json()).code, 'method_not_allowed')
  for (const [settings, expected] of [
    [{...env, WAITLIST_OPEN: ' false '}, {open: false, state: 'closed'}],
    [{...env, WAITLIST_OPEN: ' true '}, {open: true, siteKey: env.TURNSTILE_SITE_KEY}],
    [{...env, TURNSTILE_SITE_KEY: '   '}, {open: false, state: 'unavailable'}],
    [{...env, RATE_LIMIT_SECRET: 'short'}, {open: false, state: 'unavailable'}]
  ]) {
    const response = config(context('/api/waitlist/config', {settings}))
    assert.equal(response.status, 200)
    assert.match(response.headers.get('Content-Type'), /^application\/json/)
    assert.deepEqual(await response.json(), expected)
  }
})

test('validates structured State / FCT and Abuja/FCT area fields', async () => {
  const before = verifyCalls
  const withoutCity = {...base, phone_e164: '08077770001'}
  delete withoutCity.city_area
  const invalidBodies = [
    [withoutCity, 'state_or_fct'],
    [{...base, state_or_fct: 'Atlantis'}, 'state_or_fct'],
    [{...base, state_or_fct: 'Lagos', fct_area: 5}, 'fct_area'],
    [{...base, state_or_fct: fctState, fct_area: 'Other', fct_area_other: 'Other'}, 'fct_area_other'],
    [{...base, state_or_fct: fctState}, 'fct_area'],
    [{...base, state_or_fct: fctState, fct_area: 'Not An Area'}, 'fct_area'],
    [{...base, state_or_fct: fctState, fct_area: 'Other'}, 'fct_area_other'],
    [{...base, state_or_fct: fctState, fct_area: 'Other', fct_area_other: 'X'}, 'fct_area_other'],
    [{...base, state_or_fct: fctState, fct_area: 'Gwarinpa', fct_area_other: 'Karshi'}, 'fct_area_other'],
    [{...base, state_or_fct: 'Lagos', fct_area: 'Gwarinpa'}, 'fct_area'],
    [{...base, state_or_fct: 'Lagos', fct_area_other: 'Karshi'}, 'fct_area']
  ]
  for (const [body, field] of invalidBodies) {
    const response = await submit(body)
    assert.equal(response.status, 400, field)
    const result = await response.json()
    assert.equal(result.code, 'invalid_input')
    assert.ok(result.fieldErrors?.[field], field)
  }
  assert.equal(verifyCalls, before)
})

test('persists structured location fields and preserves legacy payloads', async () => {
  const structured = [
    [{...base, full_name: 'Fct Resident', phone_e164: '08077770001', email_lower: 'fct1@example.org',
      state_or_fct: fctState, fct_area: 'Gwarinpa'},
      {state_or_fct: fctState, fct_area: 'Gwarinpa', city_area: fctState}],
    [{...base, role: 'business_provider', full_name: 'Fct Business', phone_e164: '08077770002',
      email_lower: 'fct2@example.org', business_name: 'Test Salon', service_type: 'Barbering',
      state_or_fct: fctState, fct_area: 'Other', fct_area_other: '  Karshi  '},
      {state_or_fct: fctState, fct_area: 'Karshi', city_area: fctState}],
    [{...base, role: 'repairman', full_name: 'Lagos Repairman', phone_e164: '08077770003',
      email_lower: 'lagos1@example.org', primary_trade: 'electrical', years_experience: 2,
      state_or_fct: 'Lagos'},
      {state_or_fct: 'Lagos', fct_area: null, city_area: 'Lagos'}]
  ]
  for (const [body] of structured) assert.equal((await submit(body, {ip: '192.0.2.30'})).status, 201)
  const legacyBody = {...base, full_name: 'Legacy Member', phone_e164: '08077770004',
    email_lower: 'legacy@example.org', city_area: 'Abuja'}
  delete legacyBody.state_or_fct
  delete legacyBody.fct_area
  assert.equal((await submit(legacyBody, {ip: '192.0.2.30'})).status, 201)
  for (const [body, expected] of structured) {
    const phone = normalizePhone(body.phone_e164)
    const {rows} = await db.query(
      'select state_or_fct, fct_area, city_area from public.waitlist_registrations where phone_e164 = $1 and role = $2',
      [phone, body.role])
    assert.deepEqual(rows[0], expected)
  }
  const legacy = await db.query(
    "select state_or_fct, fct_area, city_area from public.waitlist_registrations where phone_e164 = '+2348077770004'")
  assert.deepEqual(legacy.rows[0], {state_or_fct: null, fct_area: null, city_area: 'Abuja'})
})

test('admin dashboard, filters and CSV include structured location fields', async () => {
  const login = await report('login', {method: 'POST', body: {email: verifiedEmail, password: 'fixture-password'}})
  assert.equal(login.status, 200)
  const cookie = login.headers.get('Set-Cookie').split(';')[0]
  const summary = await (await report('summary', {cookie})).json()
  for (const area of ['gwarinpa', 'karshi', 'lagos', 'abuja']) {
    assert.ok(summary.locations.some(location => location.area === area), area)
  }
  const filters = value => ({cookie, headers: {'X-Lotu-Filters': encodeURIComponent(JSON.stringify({location: value}))}})
  const fctRows = await (await report('registrations?page=1', filters('Gwarinpa'))).json()
  assert.equal(fctRows.total, 1)
  assert.equal(fctRows.rows[0].state_or_fct, fctState)
  assert.equal(fctRows.rows[0].fct_area, 'Gwarinpa')
  const allRows = await (await report('registrations?page=1', {cookie})).json()
  assert.ok(allRows.rows.some(row => row.state_or_fct === null && row.fct_area === null && row.city_area === 'Abuja'))
  assert.ok(allRows.rows.some(row => row.state_or_fct === 'Lagos' && row.fct_area === null))
  const csv = await report('export', filters('Gwarinpa'))
  const text = await csv.text()
  assert.match(text, /city_area,state_or_fct,fct_area/)
  assert.match(text, /"Federal Capital Territory \(Abuja\)","Gwarinpa"/)
  const logoff = await report('logout', {method: 'POST', cookie})
  assert.equal(logoff.status, 200)
})

test('location migration preserves existing registrations and enforces location constraints', async () => {
  const legacyDb = await createDatabase(process.env.LOTU_TEST_PGLITE, async (name, database) => {
    if (name === '202612270001_waitlist_location.sql') {
      await database.query(
        "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version) values ('consumer', 'Legacy Member', '+2348099990001', 'Abuja', 'fixture-v1')")
    }
  })
  try {
    const {rows} = await legacyDb.query('select city_area, state_or_fct, fct_area from public.waitlist_registrations')
    assert.equal(rows.length, 1)
    assert.deepEqual(rows[0], {city_area: 'Abuja', state_or_fct: null, fct_area: null})
    await legacyDb.query(
      "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version, state_or_fct) values ('consumer', 'Lagos Member', '+2348099990002', 'Lagos', 'fixture-v1', 'Lagos')")
    await assert.rejects(legacyDb.query(
      "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version, fct_area) values ('consumer', 'Missing State', '+2348099990006', 'Abuja', 'fixture-v1', 'Wuse')"),
    {code: '23514'})
    await assert.rejects(legacyDb.query(
      "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version, state_or_fct, fct_area) values ('consumer', 'Bad Location', '+2348099990003', 'Lagos', 'fixture-v1', 'Lagos', 'Gwarinpa')"),
    {code: '23514'})
    await assert.rejects(legacyDb.query(
      "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version, state_or_fct) values ('consumer', 'Bad Location', '+2348099990004', 'Abuja', 'fixture-v1', 'Federal Capital Territory (Abuja)')"),
    {code: '23514'})
    await assert.rejects(legacyDb.query(
      "insert into public.waitlist_registrations (role, full_name, phone_e164, city_area, privacy_notice_version, state_or_fct) values ('consumer', 'Bad Location', '+2348099990005', 'Atlantis', 'fixture-v1', 'Atlantis')"),
    {code: '23514'})
  } finally { await legacyDb.close() }
})
