export const envText = value => typeof value === 'string' ? value.trim() : ''

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY'
}

export function json(status, body, headers = {}) {
  return Response.json(body, {status, headers: {...privateHeaders, ...headers}})
}

export function problem(status, code, message, fieldErrors, headers) {
  return json(status, {ok: false, code, message, ...(fieldErrors && {fieldErrors})}, headers)
}

export const unavailable = () => problem(503, 'temporarily_unavailable', 'Please try again later.')
export const invalid = fieldErrors => problem(400, 'invalid_input', 'Please check your entries.', fieldErrors)
export const forbidden = () => problem(403, 'forbidden', 'Access is not allowed.')
export const unauthenticated = () => problem(401, 'unauthenticated', 'Please sign in.')
export const limited = () => problem(429, 'too_many_requests', 'Please wait before trying again.', null, {'Retry-After': '600'})

export function isLoopback(url) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname)
}

export function secureRequest(request) {
  return new URL(request.url).protocol === 'https:' || isLoopback(request.url)
}

export function sameOrigin(request) {
  return secureRequest(request) && request.headers.get('Origin') === new URL(request.url).origin
}

export function selectMethod(request, method) {
  return request.method === method ? null
    : problem(405, 'method_not_allowed', 'Method not allowed.', null, {Allow: method})
}

export async function readJson(request, maxBytes = 8192) {
  if (!sameOrigin(request)) return {error: forbidden()}
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return {error: problem(415, 'unsupported_media_type', 'Use application/json.')}
  }
  const oversized = () => problem(413, 'payload_too_large', 'The request is too large.')
  if (Number(request.headers.get('Content-Length')) > maxBytes) return {error: oversized()}
  const reader = request.body?.getReader()
  if (!reader) return {error: invalid()}
  const bytes = new Uint8Array(maxBytes)
  let length = 0
  try {
    while (true) {
      const {done, value} = await reader.read()
      if (done) break
      if (length + value.length > maxBytes) {
        void reader.cancel().catch(() => {})
        return {error: oversized()}
      }
      bytes.set(value, length)
      length += value.length
    }
    const value = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, length)))
    if (value && typeof value === 'object' && !Array.isArray(value)) return {value}
  } catch { /* A malformed body receives the same bounded error. */ }
  finally { reader.releaseLock() }
  return {error: invalid()}
}
