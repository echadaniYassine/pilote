import { parseMoneyToCents } from './money.js'
import { formatMoney } from './money.js'

/** Validate the typed amount. Returns { cents, error } (error already translated). */
export function checkAmount(text, t, lang, remainingCents) {
  if (!String(text).trim()) return { cents: null, error: t('errors.required') }
  const cents = parseMoneyToCents(text)
  if (cents === null) return { cents: null, error: t('payments.amountInvalid') }
  if (cents <= 0) return { cents: null, error: t('payments.amountPositive') }
  if (typeof remainingCents === 'number' && cents > remainingCents) {
    return { cents, error: t('payments.amountTooHigh', { remaining: formatMoney(remainingCents, lang) }) }
  }
  return { cents, error: null }
}
