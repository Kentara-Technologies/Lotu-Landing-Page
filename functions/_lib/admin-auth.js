import {forbidden, secureRequest, unauthenticated, unavailable} from './http.js'
import {rpc, supabase} from './supabase.js'

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const jwt = /^[\w-]+\.[\w-]+\.[\w-]+$/
const cookieName = request => new URL(request.url).protocol === 'https:' ? '__Host-lotu-admin' : 'lotu-admin-local'
const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : ''

export function allowlist(env) {
  return (env.ADMIN_ALLOWED_EMAILS ?? '').split(',').map(normalizeEmail).filter(Boolean)
}

export function readSession(request) {
  if (!secureRequest(request)) return null
  const name = cookieName(request) + '='
  const token = request.headers.get('Cookie')?.split(';').map(value => value.trim())
    .find(value => value.startsWith(name))?.slice(name.length)
  return token?.length <= 3700 && jwt.test(token) ? token : null
}

export function sessionCookie(request, value = '', maxAge = 0) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return cookieName(request) + '=' + value + '; Path=/; Max-Age=' + maxAge + '; HttpOnly; SameSite=Strict' + secure
}

function claims(token) {
  try {
    const value = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

export function sessionLifetime(token) {
  const {exp} = claims(token)
  if (!Number.isSafeInteger(exp)) return 0
  const remaining = Math.floor(exp - Date.now() / 1000)
  return Number.isSafeInteger(remaining) && remaining > 0 ? Math.min(3600, remaining) : 0
}

export async function requireAdmin({request, env}, token = readSession(request)) {
  if (!token || token.length > 3700 || !jwt.test(token) || !sessionLifetime(token)) {
    return {error: unauthenticated()}
  }
  try {
    const verified = await supabase(env, '/auth/v1/user', {auth: true, token})
    if ([401, 403].includes(verified.status)) return {error: unauthenticated()}
    if (!verified.ok) return {error: unavailable()}
    const user = await verified.json()
    if (user.is_anonymous || !user.email_confirmed_at || !allowlist(env).includes(normalizeEmail(user.email))) {
      return {error: forbidden()}
    }

    const session = claims(token).session_id
    if (!uuid.test(session) || !uuid.test(user.id)) return {error: unauthenticated()}
    const active = await rpc(env, 'lotu_admin_session_active', {p_session: session, p_user: user.id})
    return active === true ? {token} : {error: unauthenticated()}
  } catch { return {error: unavailable()} }
}
