import template from './index.html'
import {requireAdmin, sessionCookie} from '../_lib/admin-auth.js'
import {privateHeaders, selectMethod} from '../_lib/http.js'

export async function serveAdmin(context) {
  const {request} = context
  const error = selectMethod(request, 'GET')
  if (error) return error

  const url = new URL(request.url)
  if (url.pathname !== '/admin/') {
    url.pathname = '/admin/'
    return new Response(null, {status: 308, headers: {...privateHeaders, Location: url.href}})
  }

  const {token, error: accessError} = await requireAdmin(context)
  const headers = new Headers({
    ...privateHeaders,
    'Content-Type': 'text/html; charset=utf-8',
    'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
  })
  if ([401, 403].includes(accessError?.status) && request.headers.has('Cookie')) {
    headers.append('Set-Cookie', sessionCookie(request))
  }

  const rewriter = new HTMLRewriter()
  if (token) rewriter.on('#admin-login', {element: node => node.remove()})
  else rewriter.on('#admin-content', {element: node => node.remove()})
  return rewriter.transform(new Response(template, {headers}))
}
