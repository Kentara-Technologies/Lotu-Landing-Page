import {envText, json, selectMethod} from '../../_lib/http.js'
import {registrationOpen, waitlistFlag} from '../../_lib/registration.js'

export function onRequest(context) {
  const error = selectMethod(context.request, 'GET')
  if (error) return error
  const open = registrationOpen(context)
  if (open) return json(200, {open, siteKey: envText(context.env.TURNSTILE_SITE_KEY)})
  const state = waitlistFlag(context.env) === 'false' ? 'closed' : 'unavailable'
  return json(200, {open, state})
}
