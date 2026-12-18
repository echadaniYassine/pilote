// Laravel API Resources wrap single items in `data`; lists are paginated.
export function unwrap(res) {
  if (res && typeof res === 'object' && !Array.isArray(res) && 'data' in res && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    return res.data
  }
  return res
}

export function listOf(res) {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data)) return res.data
  return []
}

export function metaOf(res) {
  return res?.meta ?? null
}
