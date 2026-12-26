import {envText, isLoopback} from './http.js'

export function supabaseOrigin(env) {
  try {
    const configured = envText(env.SUPABASE_URL).replace(/\/+$/, '')
    const url = new URL(configured)
    if (url.origin !== configured) return null
    if (url.protocol === 'https:' || (url.protocol === 'http:' && isLoopback(url))) return url.origin
  } catch { /* Missing or malformed configuration. */ }
  return null
}

export function supabase(env, path, {auth = false, token, body, headers = {}, method} = {}) {
  const origin = supabaseOrigin(env)
  const key = envText(auth ? env.SUPABASE_PUBLISHABLE_KEY : env.SUPABASE_SECRET_KEY)
  if (!origin || !key) throw new Error('Supabase unavailable')
  const bearer = token ?? (!auth && !key.startsWith('sb_secret_') ? key : null)
  return fetch(origin + path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: {
      apikey: key,
      ...(bearer && {Authorization: 'Bearer ' + bearer}),
      ...(body !== undefined && {'Content-Type': 'application/json'}),
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
    signal: AbortSignal.timeout(4500)
  })
}

export async function rpc(env, name, body) {
  const response = await supabase(env, '/rest/v1/rpc/' + name, {body})
  if (!response.ok) throw new Error('Database unavailable')
  return response.json()
}

export async function takeRateSlot({request, env}, scope, limit) {
  const secret = envText(env.RATE_LIMIT_SECRET)
  const ip = isLoopback(request.url) ? 'loopback' : request.headers.get('CF-Connecting-IP')
  if (!ip || secret.length < 32) throw new Error('Rate limiter unavailable')
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign'])
  const hash = await crypto.subtle.sign('HMAC', key, encoder.encode(scope + '|' + ip))
  const bucket = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
  return (await rpc(env, 'lotu_take_rate_slot', {p_bucket: bucket, p_limit: limit})) === true
}
