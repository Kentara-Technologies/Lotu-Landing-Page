import {envText, isLoopback, secureRequest} from './http.js'
import {supabaseOrigin} from './supabase.js'

export const roles = ['consumer', 'business_provider', 'repairman']
const trades = ['electrical', 'plumbing', 'carpentry']
const cleanText = value => !/[\u0000-\u001f\u007f]/.test(value)

export function waitlistFlag(env) {
  const flag = env.WAITLIST_OPEN
  return typeof flag === 'boolean' ? String(flag) : envText(flag)
}

export function registrationOpen({request, env}) {
  const local = isLoopback(request.url)
  const issues = []
  if (!secureRequest(request)) issues.push('HTTPS required')
  const flag = waitlistFlag(env)
  if (flag !== 'true') issues.push(flag === 'false' ? 'WAITLIST_OPEN disabled' : 'WAITLIST_OPEN missing or invalid')
  if (!supabaseOrigin(env)) issues.push('SUPABASE_URL missing or invalid origin')
  if (!envText(env.SUPABASE_SECRET_KEY)) issues.push('SUPABASE_SECRET_KEY missing or empty')
  if (!/^[a-zA-Z0-9._-]{1,40}$/.test(envText(env.PRIVACY_NOTICE_VERSION))) {
    issues.push('PRIVACY_NOTICE_VERSION missing or invalid format')
  }
  if (envText(env.RATE_LIMIT_SECRET).length < 32) issues.push('RATE_LIMIT_SECRET missing or too short')
  for (const name of ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']) {
    const key = envText(env[name])
    if (!key) issues.push(name + ' missing or empty')
    else if (!local && /^[123]x0{6}/.test(key)) issues.push(name + ' test key outside loopback')
  }
  try {
    const configuredOrigin = envText(env.SITE_ORIGIN).replace(/\/+$/, '')
    const site = new URL(configuredOrigin)
    if (site.origin !== configuredOrigin) issues.push('SITE_ORIGIN must be a single origin without a path')
    else if (site.origin !== new URL(request.url).origin) issues.push('SITE_ORIGIN differs from request origin')
  } catch { issues.push('SITE_ORIGIN missing or invalid URL') }

  // Only constant diagnostic labels in the local Worker console, never binding values or request data.
  if (local && issues.length) console.warn('[waitlist] ' + issues.join(', '))
  return issues.length === 0
}

export function normalizePhone(value) {
  if (typeof value !== 'string' || !/^\+?[0-9 ()-]+$/.test(value.trim())) return null
  const digits = value.trim().replace(/[ ()-]/g, '')
  const match = digits.match(/^(?:0|\+?234)([789][01]\d{8})$/)
  return match ? '+234' + match[1] : null
}

export function validateRegistration(body, env) {
  const errors = {}
  const role = body.role
  const record = {role, privacy_notice_version: envText(env.PRIVACY_NOTICE_VERSION)}

  const readText = (field, min, max, required = true) => {
    const raw = body[field]
    const value = typeof raw === 'string' ? raw.trim() : ''
    if (!required && (raw == null || raw === '' || (typeof raw === 'string' && !value))) return null
    if (value.length < min || value.length > max || !cleanText(value)) {
      errors[field] = 'Enter ' + min + ' to ' + max + ' characters.'
    }
    return value
  }

  if (!roles.includes(role)) errors.role = 'Choose a valid role.'
  record.full_name = readText('full_name', 2, 120)
  record.city_area = readText('city_area', 2, 120)
  record.phone_e164 = normalizePhone(body.phone_e164)
  if (!record.phone_e164) errors.phone_e164 = 'Enter a valid Nigerian mobile number.'
  record.email_lower = readText('email_lower', 3, 254, false)?.toLowerCase() ?? null
  if (record.email_lower && !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(record.email_lower)) {
    errors.email_lower = 'Enter a valid email address.'
  }
  if (body.privacy_acknowledged !== true) errors.privacy_acknowledged = 'Acknowledge the privacy notice.'
  if (body.marketing_opt_in !== undefined && typeof body.marketing_opt_in !== 'boolean') {
    errors.marketing_opt_in = 'Choose a valid marketing preference.'
  }
  record.marketing_opt_in = body.marketing_opt_in === true

  if (role === 'consumer') record.service_interests = readText('service_interests', 1, 240, false)
  if (role === 'business_provider') {
    record.business_name = readText('business_name', 2, 160)
    record.service_type = readText('service_type', 2, 120)
  }
  if (role === 'repairman') {
    record.primary_trade = body.primary_trade
    record.years_experience = body.years_experience
    if (!trades.includes(record.primary_trade)) errors.primary_trade = 'Choose a valid trade.'
    if (!Number.isInteger(record.years_experience) || record.years_experience < 0 || record.years_experience > 70) {
      errors.years_experience = 'Enter a whole number from 0 to 70.'
    }
  }

  const source = body.source
  if (source != null && source !== '') {
    const allowed = (env.WAITLIST_SOURCES ?? '').split(',').map(value => value.trim())
    if (typeof source !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(source) || !allowed.includes(source)) {
      errors.source = 'Invalid referral source.'
    } else record.source = source
  }

  const token = body.turnstile_token
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    errors.turnstile_token = 'Complete the security check.'
  }
  if (body.website != null && body.website !== '') errors.website = 'Unable to accept this submission.'
  return {record, token, errors}
}

export async function verifyTurnstile({request, env}, token) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({secret: envText(env.TURNSTILE_SECRET_KEY), response: token}),
    signal: AbortSignal.timeout(4500),
    redirect: 'manual'
  })
  if (!response.ok) throw new Error('Verification unavailable')
  const result = await response.json()
  if (!result.success) {
    const clientErrors = ['invalid-input-response', 'timeout-or-duplicate']
    if (result['error-codes']?.every(code => clientErrors.includes(code)) && result['error-codes'].length) return false
    throw new Error('Verification unavailable')
  }
  // Cloudflare's localhost test key supplies dummy action and hostname values.
  if (isLoopback(request.url) && envText(env.TURNSTILE_SITE_KEY) === '1x00000000000000000000AA') return true
  return result.action === 'waitlist' && result.hostname === new URL(envText(env.SITE_ORIGIN)).hostname
}
