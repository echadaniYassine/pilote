import { addDays, isoDate, startOfWeek, toDate } from './format.js'

export const DEFAULT_HOURS = [8, 9, 10, 11, 14, 15, 16, 17]
export const VISIBLE_STATUSES = ['requested', 'approved', 'completed']

/** Monday..Saturday of the week that contains `date`. */
export function weekDays(date) {
  const monday = startOfWeek(date)
  return Array.from({ length: 6 }, (_, i) => addDays(monday, i))
}

/** Rows of the planner: opening hours plus any hour that has a lesson. */
export function plannerHours(lessons) {
  const set = new Set(DEFAULT_HOURS)
  lessons.forEach((l) => {
    const d = toDate(l.starts_at)
    if (d) set.add(d.getHours())
  })
  return [...set].sort((a, b) => a - b)
}

/** Lessons grouped by "YYYY-MM-DD|hour". */
export function lessonsByCell(lessons) {
  const map = {}
  lessons.forEach((l) => {
    const d = toDate(l.starts_at)
    if (!d) return
    const key = `${isoDate(d)}|${d.getHours()}`
    ;(map[key] ??= []).push(l)
  })
  return map
}

/** Translated sentences for a 409 double-booking response. */
export function conflictMessages(t, conflicts = []) {
  return conflicts.map((c) => t(`planner.conflicts.${c}`, { defaultValue: c }))
}

/** Local "YYYY-MM-DDTHH:mm:00" plus the browser's UTC offset. */
export function localIso(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const [hh, mm] = timeStr.split(':').map(Number)
  const date = new Date(y, m - 1, d, hh, mm, 0)
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const abs = Math.abs(offset)
  const pad = (n) => String(n).padStart(2, '0')
  return `${dateStr}T${pad(hh)}:${pad(mm)}:00${sign}${pad(Math.trunc(abs / 60))}:${pad(abs % 60)}`
}
