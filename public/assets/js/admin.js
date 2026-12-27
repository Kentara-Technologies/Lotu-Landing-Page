async function api(action, options) {
  return fetch('/api/admin/' + action, {cache: 'no-store', signal: AbortSignal.timeout(15000), ...options})
}

const signin = document.querySelector('#signin')
if (signin) {
  signin.addEventListener('submit', async event => {
    event.preventDefault()
    const button = signin.querySelector('button')
    const message = document.querySelector('#signin-status')
    if (button.disabled) return
    button.disabled = true
    message.textContent = 'Signing in…'
    try {
      const response = await api('login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(Object.fromEntries(new FormData(signin)))
      })
      if (response.ok) {
        signin.reset()
        location.reload()
      } else {
        const messages = {
          401: 'Check your email and password.',
          403: 'This account is not authorized for the Lotu dashboard.',
          429: 'Too many attempts. Please wait before trying again.'
        }
        message.textContent = messages[response.status] || 'Sign-in is temporarily unavailable.'
      }
    } catch {
      message.textContent = 'Could not connect. Please try again.'
    } finally {
      signin.elements.password.value = ''
      button.disabled = false
    }
  })
}

const dashboard = document.querySelector('#admin-content')
if (dashboard) startDashboard()

function startDashboard() {
  const filters = document.querySelector('#filters')
  const period = document.querySelector('#period')
  const body = dashboard.querySelector('tbody')
  const previous = document.querySelector('#previous')
  const next = document.querySelector('#next')
  const exportButton = document.querySelector('#export')
  const status = document.querySelector('#report-status')
  const pageStatus = document.querySelector('#page-status')
  const roles = {consumer: 'Consumer', business_provider: 'Business Service Provider', repairman: 'Repairman'}
  const dateFormat = new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Lagos', dateStyle: 'medium'})
  const shortDate = new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Lagos', month: 'short', day: 'numeric'})
  let criteria = {}
  let page = 1
  let generation = 0

  function endSession() {
    generation++
    dashboard.hidden = true
    body.replaceChildren()
    location.reload()
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) endSession()
  })

  function hideData() {
    for (const value of dashboard.querySelectorAll('[data-stat], [data-count]')) value.textContent = '—'
    document.querySelector('#locations').replaceChildren()
    document.querySelector('#axis').replaceChildren()
    document.querySelector('.trend').textContent = 'Trend unavailable'
    body.replaceChildren()
    previous.disabled = next.disabled = exportButton.disabled = true
    pageStatus.textContent = ''
  }

  function requestOptions() {
    const {role, from, through, location, service, search} = criteria
    const params = new URLSearchParams({page, days: period.value})
    for (const [key, value] of Object.entries({role, from, through})) {
      if (value) params.set(key, value)
    }
    const terms = Object.fromEntries(Object.entries({location, service, search}).filter(([, value]) => value))
    return {query: '?' + params, headers: {'X-Lotu-Filters': encodeURIComponent(JSON.stringify(terms))}}
  }

  function drawTrend(data) {
    const container = document.querySelector('.trend')
    const axis = document.querySelector('#axis')
    container.replaceChildren()
    axis.replaceChildren()
    if (!data.length) return
    const max = Math.max(1, ...data.map(day => day.count))
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 300 100')
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', data.map(day => day.date + ' — ' + day.count).join(', '))
    const baseline = document.createElementNS(svg.namespaceURI, 'line')
    for (const [key, value] of Object.entries({x1: 2, x2: 298, y1: 94, y2: 94, class: 'baseline'})) {
      baseline.setAttribute(key, value)
    }
    const line = document.createElementNS(svg.namespaceURI, 'polyline')
    line.setAttribute('points', data.map((day, index) => (2 + 296 * index / Math.max(1, data.length - 1)) + ',' + (94 - 88 * day.count / max)).join(' '))
    svg.append(baseline, line)
    const scale = document.createElement('div')
    scale.className = 'trend-scale'
    scale.setAttribute('aria-hidden', 'true')
    for (const value of [max, 0]) {
      const label = document.createElement('span')
      label.textContent = value
      scale.append(label)
    }
    container.append(scale, svg)
    const ticks = data.length > 7 ? 5 : data.length
    for (let index = 0; index < ticks; index++) {
      const day = data[Math.round(index * (data.length - 1) / Math.max(1, ticks - 1))]
      const label = document.createElement('span')
      label.textContent = shortDate.format(new Date(day.date + 'T12:00:00Z'))
      axis.append(label)
    }
  }

  function renderSummary(data) {
    for (const item of dashboard.querySelectorAll('[data-stat]')) item.textContent = data[item.dataset.stat]
    for (const item of dashboard.querySelectorAll('[data-count]')) {
      const key = item.dataset.count
      item.textContent = data.yesterdayRoles[key] + ' yesterday · ' + data.roles[key] + ' total'
    }
    const list = document.querySelector('#locations')
    const places = [...data.locations]
    if (data.otherLocations) places.push({area: 'Other locations', total: data.otherLocations})
    if (!places.length) list.textContent = 'No matching locations.'
    for (const {area, total} of places) {
      const row = document.createElement('div')
      row.className = 'row'
      const name = document.createElement('span')
      name.textContent = area
      const count = document.createElement('strong')
      count.textContent = total
      row.append(name, count)
      list.append(row)
    }
    drawTrend(data.trend)
  }

  function renderRows(data) {
    const pages = Math.max(1, Math.ceil(data.total / data.pageSize))
    for (const record of data.rows) {
      const row = body.insertRow()
      const values = [
        record.business_name ? record.full_name + ' · ' + record.business_name : record.full_name,
        roles[record.role], record.state_or_fct || record.city_area, record.fct_area,
        record.service_type ?? record.primary_trade ?? record.service_interests,
        record.phone_e164, record.email_lower, dateFormat.format(new Date(record.created_at))
      ]
      for (const value of values) row.insertCell().textContent = value ?? '—'
    }
    if (!data.rows.length) {
      const cell = body.insertRow().insertCell()
      cell.colSpan = 8
      cell.textContent = 'No matching registrations.'
    }
    pageStatus.textContent = 'Page ' + page + ' of ' + pages + ' · ' + data.total + ' matching'
    previous.disabled = page <= 1
    next.disabled = page >= pages
    exportButton.disabled = !data.total
  }

  async function loadReports() {
    const current = ++generation
    hideData()
    status.textContent = 'Loading registrations…'
    const {query, headers} = requestOptions()
    try {
      const responses = await Promise.all(['summary', 'registrations'].map(action => api(action + query, {headers})))
      if (current !== generation) return
      if (responses.some(response => [401, 403].includes(response.status))) return endSession()
      if (responses.some(response => response.status === 400)) {
        status.textContent = 'Check the filters and try again.'
        return
      }
      if (responses.some(response => !response.ok)) throw new Error('Report unavailable')
      const [summary, records] = await Promise.all(responses.map(response => response.json()))
      if (current !== generation) return
      renderSummary(summary)
      renderRows(records)
      status.textContent = ''
    } catch {
      if (current === generation) status.textContent = 'Reports are temporarily unavailable. Please try again.'
    }
  }

  filters.addEventListener('submit', event => {
    event.preventDefault()
    const pending = Object.fromEntries(new FormData(filters))
    if (pending.from && pending.through && pending.from > pending.through) {
      status.textContent = 'Choose an end date on or after the start date.'
      return
    }
    criteria = pending
    page = 1
    loadReports()
  })
  filters.addEventListener('reset', () => {
    criteria = {}
    page = 1
    loadReports()
  })
  period.addEventListener('change', loadReports)
  previous.addEventListener('click', () => { page--; loadReports() })
  next.addEventListener('click', () => { page++; loadReports() })

  exportButton.addEventListener('click', async () => {
    const current = generation
    const {query, headers} = requestOptions()
    exportButton.disabled = true
    status.textContent = 'Preparing CSV…'
    try {
      const response = await api('export' + query, {headers})
      if ([401, 403].includes(response.status)) return endSession()
      if (current !== generation) return
      if (!response.ok) {
        status.textContent = (await response.json()).message
        return
      }
      const blob = await response.blob()
      if (current !== generation) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'lotu-waitlist.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      status.textContent = 'CSV downloaded.'
    } catch {
      if (current === generation) status.textContent = 'Could not download CSV. Please try again.'
    } finally {
      if (current === generation) exportButton.disabled = false
    }
  })

  document.querySelector('#signout').addEventListener('click', async event => {
    const button = event.currentTarget
    button.disabled = true
    generation++
    hideData()
    status.textContent = 'Signing out…'
    try {
      const response = await api('logout', {method: 'POST'})
      if (response.ok || response.status === 503) return endSession()
      throw new Error('Sign-out failed')
    } catch {
      status.textContent = 'Could not sign out. Please try again.'
      button.disabled = false
    }
  })
  dashboard.hidden = false
  loadReports()
}
