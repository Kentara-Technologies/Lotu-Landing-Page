import {
  envText, forbidden, invalid, json, limited, privateHeaders, problem, readJson, sameOrigin,
  selectMethod, unauthenticated, unavailable
} from '../../_lib/http.js'
import {allowlist, readSession, requireAdmin, sessionCookie, sessionLifetime} from '../../_lib/admin-auth.js'
import {csvLimit, pageSize, reportOptions, toCsv} from '../../_lib/reporting.js'
import {rpc, supabase, takeRateSlot} from '../../_lib/supabase.js'

async function login(context) {
  const {request, env} = context
  const {value, error} = await readJson(request, 4096)
  if (error) return error
  if (!allowlist(env).length || !envText(env.SUPABASE_PUBLISHABLE_KEY)) return unavailable()
  const email = typeof value.email === 'string' ? value.email.trim().toLowerCase() : ''
  const password = value.password
  if (!/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(email) || email.length > 254
    || typeof password !== 'string' || !password.length || password.length > 1024) return invalid()

  if (!await takeRateSlot(context, 'admin-login', 8)) return limited()
  const response = await supabase(env, '/auth/v1/token?grant_type=password', {auth: true, body: {email, password}})
  if (response.status === 429) return limited()
  if ([400, 401, 403].includes(response.status)) return unauthenticated()
  if (!response.ok) return unavailable()
  const {access_token: token} = await response.json()
  if (typeof token !== 'string') return unavailable()
  const access = await requireAdmin(context, token)
  if (access.error) return access.error
  return json(200, {ok: true}, {'Set-Cookie': sessionCookie(request, token, sessionLifetime(token))})
}

async function logout({request, env}) {
  if (!sameOrigin(request)) return forbidden()
  const headers = {'Set-Cookie': sessionCookie(request)}
  const token = readSession(request)
  if (token) {
    try {
      const response = await supabase(env, '/auth/v1/logout?scope=local', {auth: true, token, method: 'POST'})
      if (!response.ok && response.status !== 401) throw new Error('Logout unavailable')
    } catch {
      return problem(503, 'temporarily_unavailable', 'Signed out in this browser. Server sign-out could not be confirmed.', null, headers)
    }
  }
  return json(200, {ok: true}, headers)
}

export async function onRequest(context) {
  const {params, request, env} = context
  const action = params.action
  if (!['login', 'logout', 'session', 'summary', 'registrations', 'export'].includes(action)) {
    return problem(404, 'not_found', 'Not found.')
  }
  const error = selectMethod(request, ['login', 'logout'].includes(action) ? 'POST' : 'GET')
  if (error) return error

  try {
    if (action === 'login') return await login(context)
    if (action === 'logout') return await logout(context)

    const access = await requireAdmin(context)
    if (access.error) return access.error
    if (action === 'session') return json(200, {ok: true, role: 'admin', permissions: ['read', 'export']})

    const options = reportOptions(request)
    if (!options) return invalid()
    const {filters, page, days} = options
    if (action === 'summary') {
      const summary = await rpc(env, 'lotu_summary', {p_filters: filters, p_days: days})
      return json(200, {ok: true, ...summary})
    }

    const exporting = action === 'export'
    const result = await rpc(env, 'lotu_registrations', {
      p_filters: filters,
      p_limit: exporting ? csvLimit + 1 : pageSize,
      p_offset: exporting ? 0 : (page - 1) * pageSize
    })
    if (!exporting) return json(200, {ok: true, page, pageSize, ...result})
    if (result.total > csvLimit) {
      return problem(413, 'export_too_large', 'Narrow your filters to export up to 2,000 registrations.')
    }
    return new Response('\uFEFF' + toCsv(result.rows), {
      headers: {
        ...privateHeaders,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="lotu-waitlist.csv"'
      }
    })
  } catch { return unavailable() }
}
