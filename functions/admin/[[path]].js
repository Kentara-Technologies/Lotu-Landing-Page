import {requireAdmin, sessionCookie} from '../_lib/admin-auth.js'
import {privateHeaders, selectMethod} from '../_lib/http.js'

export async function onRequest(context) {
  const {request} = context
  const error = selectMethod(request, 'GET')
  if (error) return error

  const {token, error: accessError} = await requireAdmin(context)
  const asset = await context.next()
  const headers = new Headers(asset.headers)
  for (const [name, value] of Object.entries(privateHeaders)) headers.set(name, value)
  headers.set('X-Robots-Tag', 'noindex')
  headers.set('Content-Security-Policy', "frame-ancestors 'none'")
  if ([401, 403].includes(accessError?.status) && request.headers.has('Cookie')) {
    headers.append('Set-Cookie', sessionCookie(request))
  }
  const response = new Response(asset.body, {status: asset.status, headers})
  if (!asset.headers.get('content-type')?.includes('text/html') || !asset.ok) return response

  const rewriter = new HTMLRewriter()
  if (token) rewriter.on('#admin-login', {element: node => node.remove()})
  else rewriter.on('#admin-content', {element: node => node.remove()})
  return rewriter.transform(response)
}
