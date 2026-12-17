import {serveAdmin} from './functions/admin/page.js'
import {onRequest as adminApi} from './functions/api/admin/[action].js'
import {onRequest as waitlistConfig} from './functions/api/waitlist/config.js'
import {onRequest as waitlist} from './functions/api/waitlist/index.js'
import {problem} from './functions/_lib/http.js'

const adminPages = new Set(['/admin', '/admin/', '/admin/index', '/admin/index.html'])

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname
    const context = {request, env}
    const apiPath = path.replace(/\/$/, '')
    if (apiPath === '/api/waitlist') return waitlist(context)
    if (apiPath === '/api/waitlist/config') return waitlistConfig(context)
    const admin = /^\/api\/admin\/([^/]+)$/.exec(apiPath)
    if (admin) return adminApi({...context, params: {action: admin[1]}})
    if (path === '/api' || path.startsWith('/api/')) {
      return problem(404, 'not_found', 'Not found.')
    }

    if (adminPages.has(path)) return serveAdmin(context)
    return env.ASSETS.fetch(request)
  }
}
