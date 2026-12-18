// Money is always an integer number of centimes (1 MAD = 100 centimes).
import { localeTag } from './format.js'

/** 150000 -> "1,500 MAD" (en), "1 500 MAD" (fr), "1,500.50 MAD" ... */
export function formatMoney(cents, lang = 'en') {
  if (cents === null || cents === undefined || Number.isNaN(Number(cents))) return '—'
  const value = Math.trunc(Number(cents))
  const negative = value < 0
  const abs = Math.abs(value)
  const whole = Math.trunc(abs / 100)
  const rest = abs % 100
  const nf = new Intl.NumberFormat(localeTag(lang), {
    minimumFractionDigits: rest ? 2 : 0,
    maximumFractionDigits: 2,
  })
  // whole + rest/100 is exact to 2 decimals for any realistic amount; formatting only.
  const text = nf.format(whole + rest / 100)
  return `${negative ? '-' : ''}${text} MAD`
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/**
 * Parse a typed MAD amount into integer centimes using string math only.
 * Accepts "1500", "1 500", "1,500", "1.500,50", "1500.5", "1 500,00 MAD", Arabic digits.
 * Returns null when the text is not a valid positive-or-zero amount with at most 2 decimals.
 */
export function parseMoneyToCents(input) {
  if (input === null || input === undefined) return null
  let s = String(input).trim()
  if (!s) return null
  s = s
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
    .replace(/(mad|dh|dhs|درهم)/gi, '')
    .replace(/[\s\u00a0\u202f']/g, '')
  if (!s || !/^[0-9.,]+$/.test(s)) return null

  let intPart = s
  let fracPart = ''
  const lastDot = s.lastIndexOf('.')
  const lastComma = s.lastIndexOf(',')
  const sepIndex = Math.max(lastDot, lastComma)

  if (sepIndex !== -1) {
    const sep = s[sepIndex]
    const other = sep === '.' ? ',' : '.'
    const after = s.slice(sepIndex + 1)
    const sameCount = s.split(sep).length - 1
    const hasOther = s.includes(other)
    // The last separator is a decimal mark when both kinds appear, or when it is
    // the only one of its kind and is followed by 1 or 2 digits.
    const isDecimal = hasOther || (sameCount === 1 && after.length >= 1 && after.length <= 2)
    if (isDecimal) {
      if (hasOther && s.indexOf(other) > sepIndex) return null
      intPart = s.slice(0, sepIndex)
      fracPart = after
      if (!/^[0-9]{1,2}$/.test(fracPart)) return null
      if (!validGrouping(intPart, other)) return null
      intPart = intPart.split(other).join('')
    } else {
      // Thousand separators only: every group after the first must have 3 digits.
      if (!validGrouping(s, sep)) return null
      intPart = s.split(sep).join('')
    }
  }

  if (!/^[0-9]+$/.test(intPart)) return null
  intPart = intPart.replace(/^0+(?=\d)/, '')
  if (intPart.length > 12) return null
  const cents = `${intPart}${fracPart.padEnd(2, '0')}`.replace(/^0+(?=\d)/, '')
  return Number(cents)
}

function validGrouping(text, sep) {
  if (!text.includes(sep)) return /^[0-9]+$/.test(text)
  const groups = text.split(sep)
  if (!/^[0-9]{1,3}$/.test(groups[0])) return false
  return groups.slice(1).every((g) => /^[0-9]{3}$/.test(g))
}

/** 150050 -> "1500.50" for pre-filling an input (no grouping). */
export function centsToInput(cents) {
  if (cents === null || cents === undefined) return ''
  const abs = Math.abs(Math.trunc(Number(cents)))
  const whole = String(Math.trunc(abs / 100))
  const rest = abs % 100
  return rest ? `${whole}.${String(rest).padStart(2, '0')}` : whole
}
