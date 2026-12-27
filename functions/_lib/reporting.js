import {roles} from './registration.js'

export const csvLimit = 2000
export const pageSize = 25
const textFields = ['location', 'service', 'search']

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '2000-01-01' || value > '9999-12-31') return false
  const time = Date.parse(value + 'T00:00:00Z')
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

export function reportOptions(request) {
  const params = new URL(request.url).searchParams
  const filters = {}
  const role = params.get('role')
  if (role) {
    if (!roles.includes(role)) return null
    filters.role = role
  }
  for (const key of ['from', 'through']) {
    const value = params.get(key)
    if (value) {
      if (!validDate(value)) return null
      filters[key] = value
    }
  }
  if (filters.from > filters.through) return null

  try {
    const raw = request.headers.get('X-Lotu-Filters')
    if (raw) {
      if (raw.length > 5000) return null
      const terms = JSON.parse(decodeURIComponent(raw))
      if (!terms || typeof terms !== 'object' || Array.isArray(terms)) return null
      for (const key of textFields) {
        if (!(key in terms)) continue
        if (typeof terms[key] !== 'string' || terms[key].length > 120 || /[\u0000-\u001f\u007f]/.test(terms[key])) return null
        const value = terms[key].trim()
        if (value) filters[key] = value
      }
    }
  } catch { return null }

  const rawPage = params.get('page') ?? '1'
  const page = Number(rawPage)
  const days = Number(params.get('days') ?? '7')
  if (!/^[1-9]\d{0,6}$/.test(rawPage) || ![7, 30].includes(days)) return null
  return {filters, page, days}
}

const csvFields = [
  'role', 'full_name', 'phone_e164', 'email_lower', 'city_area', 'state_or_fct', 'fct_area',
  'business_name', 'service_type', 'primary_trade', 'years_experience', 'service_interests',
  'marketing_opt_in', 'privacy_notice_version', 'consented_at', 'source', 'created_at'
]

function csvCell(value) {
  const text = String(value ?? '')
  const safe = /^[\t\r\n]|^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function toCsv(rows) {
  return [csvFields.join(','), ...rows.map(row => csvFields.map(field => csvCell(row[field])).join(','))].join('\r\n') + '\r\n'
}
