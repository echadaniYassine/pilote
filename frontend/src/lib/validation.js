const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isEmail(value) {
  return EMAIL_RE.test(String(value || '').trim())
}

/** Returns translation keys per field. */
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'errors.required'
  else if (!isEmail(email)) errors.email = 'errors.email'
  if (!password) errors.password = 'errors.required'
  return errors
}

/** Returns translated messages per field. */
export function validatePasswords({ password, password_confirmation }, t) {
  const errors = {}
  if (!password) errors.password = t('errors.required')
  else if (password.length < 8) errors.password = t('auth.passwordShort')
  if (!password_confirmation) errors.password_confirmation = t('errors.required')
  else if (password && password !== password_confirmation) errors.password_confirmation = t('auth.passwordMismatch')
  return errors
}

/** Map a 422 ApiError onto field names. */
export function fieldErrors(err, fields) {
  const out = {}
  fields.forEach((f) => {
    const m = err?.field?.(f)
    if (m) out[f] = m
  })
  return out
}
