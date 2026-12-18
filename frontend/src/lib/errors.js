/** Human message for an ApiError (translated for transport-level cases). */
export function errorText(t, error) {
  if (!error) return ''
  if (error.status === 0) return t('errors.network')
  if (error.status === 403) return t('errors.forbidden')
  if (error.status === 429) return t('errors.tooMany')
  return error.message || t('errors.title')
}
