// Locale helpers. Arabic uses Western digits (0-9) and short numeric dates.
export function localeTag(lang) {
  if (lang === 'fr') return 'fr-FR'
  if (lang === 'ar') return 'ar-MA-u-nu-latn'
  return 'en-GB'
}

function toDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  // Date-only strings are calendar dates: read them as local dates, not UTC.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value, lang = 'en') {
  const date = toDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat(localeTag(lang), { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

export function formatTime(value, lang = 'en') {
  const date = toDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat(localeTag(lang), { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function formatDateTime(value, lang = 'en') {
  const date = toDate(value)
  if (!date) return '—'
  return `${formatDate(date, lang)} ${formatTime(date, lang)}`
}

export function formatWeekdayShort(value, lang = 'en') {
  const date = toDate(value)
  if (!date) return ''
  return new Intl.DateTimeFormat(localeTag(lang), { weekday: 'short' }).format(date)
}

/** "Tue 22/12" style label. */
export function formatDayLabel(value, lang = 'en') {
  const date = toDate(value)
  if (!date) return ''
  const dm = new Intl.DateTimeFormat(localeTag(lang), { day: '2-digit', month: '2-digit' }).format(date)
  return `${formatWeekdayShort(date, lang)} ${dm}`
}

export function formatNumber(value, lang = 'en') {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat(localeTag(lang)).format(value)
}

export function formatBytes(bytes, lang = 'en') {
  if (!bytes && bytes !== 0) return ''
  const nf = new Intl.NumberFormat(localeTag(lang), { maximumFractionDigits: 0 })
  const unit = lang === 'fr' ? 'Ko' : 'KB'
  return `${nf.format(Math.max(1, Math.round(bytes / 1024)))} ${unit}`
}

/** Local YYYY-MM-DD for a Date. */
export function isoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Monday of the week containing `date` (local time, 00:00). */
export function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - day)
  return d
}

export function addDays(date, days) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + days)
  return d
}

export function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export { toDate }
