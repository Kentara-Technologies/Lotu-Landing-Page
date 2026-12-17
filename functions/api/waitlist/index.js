import {forbidden, sameOrigin, invalid, json, limited, problem, readJson, selectMethod, unavailable} from '../../_lib/http.js'
import {registrationOpen, validateRegistration, verifyTurnstile} from '../../_lib/registration.js'
import {supabase, takeRateSlot} from '../../_lib/supabase.js'

export async function onRequest(context) {
  const {request, env} = context
  const methodError = selectMethod(request, 'POST')
  if (methodError) return methodError
  if (!sameOrigin(request)) return forbidden()
  if (!registrationOpen(context)) return unavailable()

  const {value, error} = await readJson(request)
  if (error) return error
  const {record, token, errors} = validateRegistration(value, env)
  if (Object.keys(errors).length) return invalid(errors)

  try {
    if (!await takeRateSlot(context, 'waitlist', 10)) return limited()
    if (!await verifyTurnstile(context, token)) return invalid({turnstile_token: 'Complete the security check again.'})
    const result = await supabase(env, '/rest/v1/waitlist_registrations', {
      body: record,
      headers: {Prefer: 'return=minimal'}
    })
    if (result.status === 201) return json(201, {ok: true, code: 'registered', message: 'You’re on the waitlist.'})
    if (result.status === 409 && (await result.json()).code === '23505') {
      return problem(409, 'already_registered', 'You’re already on the waitlist for this role.')
    }
  } catch { /* Upstream errors can contain personal data. */ }
  return unavailable()
}
