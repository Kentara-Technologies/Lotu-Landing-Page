const form = document.querySelector('#registration')
const fields = form.elements
const choose = document.querySelector('#choose')
const change = document.querySelector('#change')
const feedback = document.querySelector('#feedback')
const submit = form.querySelector('[type=submit]')
const submitLabel = submit.firstChild
const preview = document.querySelector('#preview')
let selected

let verificationWidget
let turnstileSiteKey
let registrationOpen = false
const submitStatus = document.querySelector('#submit-status')
const FCT_STATE = 'Federal Capital Territory (Abuja)'
const stateSelect = document.querySelector('#state_or_fct')
const fctAreaField = document.querySelector('#fct-area-field')
const fctAreaSelect = document.querySelector('#fct_area')
const fctAreaOtherField = document.querySelector('#fct-area-other-field')
const fctAreaOtherInput = document.querySelector('#fct_area_other')

function availability(message) {
  preview.textContent = message
  preview.hidden = !message
}

async function configureRegistration() {
  let response
  try {
    response = await fetch('/api/waitlist/config', {
      cache: 'no-store', signal: AbortSignal.timeout(5000)
    })
  } catch {
    availability('We couldn’t reach the waitlist service. Please check your connection and try again.')
    return
  }
  if (!response.ok) {
    availability('The waitlist service is unavailable. Please try again later.')
    return
  }
  let config
  try {
    config = await response.json()
  } catch {
    availability('The waitlist service is unavailable. Please try again later.')
    return
  }
  if (config?.open === false && config.state === 'closed') {
    availability('The waitlist is currently closed.')
    return
  }
  if (config?.open === false && config.state === 'unavailable') {
    availability('The waitlist is temporarily unavailable. Please check back later.')
    return
  }
  if (config?.open !== true || typeof config.siteKey !== 'string' || !config.siteKey.trim()) {
    availability('The waitlist service is unavailable. Please try again later.')
    return
  }
  availability('Loading the security check…')
  const script = document.createElement('script')
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  const unavailable = () => availability('The security check could not load. Please reload and try again.')
  const timer = setTimeout(unavailable, 10000)
  script.onload = () => {
    clearTimeout(timer)
    if (!window.turnstile) return unavailable()
    turnstileSiteKey = config.siteKey.trim()
    if (selected) showVerification()
  }
  script.onerror = () => {
    clearTimeout(timer)
    unavailable()
  }
  document.head.append(script)
}

function showVerification() {
  if (!turnstileSiteKey || verificationWidget !== undefined) return
  try {
    verificationWidget = window.turnstile.render('#verification', {
      sitekey: turnstileSiteKey,
      action: 'waitlist',
      'error-callback': () => {
        availability('The security check is unavailable. Please reload and try again.')
      },
      callback: () => availability('')
    })
    registrationOpen = true
    availability('')
  } catch {
    availability('The security check could not load. Please reload and try again.')
  }
}

configureRegistration()

for (const button of choose.querySelectorAll('[data-role]')) {
  button.addEventListener('click', () => {
    selected = button
    choose.hidden = true
    form.hidden = false
    const role = button.dataset.role
    form.querySelector('h1').textContent = button.querySelector('strong').textContent
    document.querySelector('#name-label').textContent = role === 'business_provider' ? 'Contact name' : 'Full name'
    for (const group of form.querySelectorAll('[data-fields]')) {
      group.hidden = group.dataset.fields !== role
      for (const field of group.querySelectorAll('input, select')) field.disabled = group.hidden
    }
    showVerification()
    form.querySelector('h1').focus()
  })
}

change.addEventListener('click', () => {
  form.reset()
  syncFctFields()
  resetVerification()
  for (const field of controls) showError(field, '')
  feedback.textContent = ''
  form.hidden = true
  choose.hidden = false
  selected.focus()
})

function normalizePhone(value) {
  if (!/^\+?[0-9 ()-]+$/.test(value)) return null
  const compact = value.replace(/[ ()-]/g, '')
  const match = compact.match(/^(?:0|\+?234)([789][01]\d{8})$/)
  return match ? '+234' + match[1] : null
}

function errorFor(field) {
  const value = field.value.trim()
  if (field.type === 'checkbox') return field.checked ? '' : 'Acknowledge the privacy notice to continue.'
  if (field.validity.badInput) return 'Enter a whole number between 0 and 70.'
  if (!value) return field.required ? 'This field is required.' : ''
  if (field.name === 'phone_e164' && !normalizePhone(value)) return 'Enter a Nigerian mobile number starting with 0 or +234.'
  if (field.type === 'email' && (!field.validity.valid || !/@[^@]+\.[^@.]+$/.test(value))) return 'Enter a valid email address.'
  if (field.type === 'number' && (!/^\d+$/.test(value) || !field.validity.valid)) return 'Enter a whole number between 0 and 70.'
  if (field.minLength > value.length || (field.maxLength >= 0 && field.maxLength < value.length)) {
    return 'Enter between ' + field.minLength + ' and ' + field.maxLength + ' characters.'
  }
  return ''
}

function showError(field, message) {
  const error = document.getElementById(field.id + '-error')
  error.textContent = message
  error.hidden = !message
  field.setAttribute('aria-invalid', String(Boolean(message)))
}

const controls = [...form.querySelectorAll('.field input, .field select')]
for (const field of controls) {
  const error = document.createElement('span')
  error.id = field.id + '-error'
  error.className = 'error'
  error.hidden = true
  field.closest('.field').append(error)
  field.setAttribute('aria-describedby', error.id)
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') showError(field, errorFor(field))
    feedback.textContent = ''
  })
}

function syncFctFields() {
  const isFct = stateSelect.value === FCT_STATE
  fctAreaField.hidden = !isFct
  fctAreaSelect.disabled = !isFct
  if (!isFct) {
    fctAreaSelect.value = ''
    showError(fctAreaSelect, '')
  }
  const isOther = isFct && fctAreaSelect.value === 'Other'
  fctAreaOtherField.hidden = !isOther
  fctAreaOtherInput.disabled = !isOther
  if (!isOther) {
    fctAreaOtherInput.value = ''
    showError(fctAreaOtherInput, '')
  }
}

stateSelect.addEventListener('change', () => {
  syncFctFields()
  if (stateSelect.getAttribute('aria-invalid') === 'true') showError(stateSelect, errorFor(stateSelect))
})

fctAreaSelect.addEventListener('change', () => {
  syncFctFields()
  if (fctAreaSelect.getAttribute('aria-invalid') === 'true') showError(fctAreaSelect, errorFor(fctAreaSelect))
})

syncFctFields()

function registrationData() {
  const data = {role: selected.dataset.role}
  for (const field of controls) {
    if (field.disabled) continue
    const value = field.value.trim()
    if (field.type === 'checkbox') data[field.name] = field.checked
    else if (value) data[field.name] = field.type === 'number' ? Number(value) : value
  }
  if (data.state_or_fct) data.city_area = data.state_or_fct
  data.phone_e164 = normalizePhone(data.phone_e164)
  if (data.email_lower) data.email_lower = data.email_lower.toLowerCase()
  data.marketing_opt_in = fields.marketing_opt_in.checked
  data.website = fields.website.value
  data.turnstile_token = new FormData(form).get('cf-turnstile-response')
  return data
}

function notify(message) {
  feedback.textContent = message
  feedback.focus()
}

function resetVerification() {
  if (verificationWidget !== undefined) window.turnstile.reset(verificationWidget)
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.matches(':disabled')) return
  if (!registrationOpen) return notify(preview.textContent + ' No details were sent.')
  let first
  for (const field of controls) {
    if (field.disabled) continue
    const error = errorFor(field)
    showError(field, error)
    if (error) first ??= field
  }
  if (first) {
    feedback.textContent = 'Please check the highlighted fields.'
    first.focus()
    return
  }

  const data = registrationData()
  if (!data.turnstile_token) return notify('Complete the security check before submitting.')

  form.querySelector('fieldset').disabled = change.disabled = true
  submitLabel.textContent = 'Submitting…'
  submitStatus.textContent = 'Submitting…'
  feedback.textContent = ''
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(form.action, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data), redirect: 'error', signal: controller.signal
    })
    if (response.status === 201) {
      const result = await response.json()
      if (result.ok === true && result.code === 'registered') {
        try { sessionStorage.setItem('lotu:welcome', data.full_name.split(/\s+/)[0]) }
        catch { /* The next page falls back to a generic welcome. */ }
        form.reset()
        location.replace('/success/')
        return
      }
    }
    if (response.status === 400) {
      const result = await response.json()
      for (const field of controls) {
        const message = result.fieldErrors?.[field.name]
        if (!field.disabled && typeof message === 'string') showError(field, message)
      }
    }
    const messages = {
      400: 'Check your details and complete the security check again.',
      409: 'You’re already on the waitlist for this role. You can choose another role if it fits.',
      413: 'Please shorten your entries and try again.',
      429: 'Too many attempts. Please wait before trying again.'
    }
    notify(messages[response.status] || 'Registration is temporarily unavailable. Please try again later.')
  } catch {
    notify('We couldn’t confirm your registration. Check your connection and try again.')
  } finally {
    clearTimeout(timer)
    form.querySelector('fieldset').disabled = change.disabled = false
    submitLabel.textContent = 'Join Waitlist '
    submitStatus.textContent = ''
    resetVerification()
  }
})
