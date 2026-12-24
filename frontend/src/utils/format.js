const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

function format(formatter, value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : formatter.format(date)
}

export const formatDate = (value) => format(dateFormat, value)
export const formatDateTime = (value) => format(dateTimeFormat, value)

/** "CAREER_PREFERENCE" -> "Career preference" */
export function humanize(value) {
  if (!value) return ''
  const text = String(value).replace(/_/g, ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function truncate(text, length = 160) {
  if (!text || text.length <= length) return text || ''
  return `${text.slice(0, length).trimEnd()}…`
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Only allow http(s) links that came from stored data. */
export function safeUrl(value) {
  if (!value || typeof value !== 'string') return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export function locationText(location) {
  if (!location) return ''
  return [location.city, location.country].filter(Boolean).join(', ')
}

export const idOf = (record) => (typeof record === 'string' ? record : record?._id || record?.id || '')

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`
