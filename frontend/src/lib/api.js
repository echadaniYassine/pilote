// Small fetch wrapper for the Pilote API (Laravel Sanctum, cookie based SPA auth).
// - same origin, credentials included
// - GET /sanctum/csrf-cookie once before the first write, then X-XSRF-TOKEN from the cookie
// - Accept: application/json and Accept-Language on every request
// - errors normalised to ApiError { status, message, errors, conflicts }

const API_PREFIX = '/api'
const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

let language = 'en'
let csrfPromise = null

export function setApiLanguage(lang) {
  language = lang
}

export function getApiLanguage() {
  return language
}

/** Test helper: forget that the CSRF cookie was fetched. */
export function resetCsrf() {
  csrfPromise = null
}

export class ApiError extends Error {
  constructor({ status, message, errors = {}, conflicts = [], data = null }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.conflicts = conflicts
    this.data = data
  }

  /** First message for a field, or null. */
  field(name) {
    const list = this.errors?.[name]
    return Array.isArray(list) && list.length ? list[0] : null
  }
}

export function readCookie(name) {
  if (typeof document === 'undefined') return null
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null
}

export function ensureCsrf() {
  if (!csrfPromise) {
    csrfPromise = fetch('/sanctum/csrf-cookie', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    }).then(
      (res) => {
        if (!res.ok) throw new Error('csrf')
      },
      (err) => {
        csrfPromise = null
        throw err
      },
    )
    csrfPromise.catch(() => {
      csrfPromise = null
    })
  }
  return csrfPromise
}

function buildUrl(path, query) {
  const url = path.startsWith('/api/') || path.startsWith('/sanctum/') ? path : `${API_PREFIX}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    params.append(key, String(value))
  })
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

async function parseBody(res) {
  if (res.status === 204) return null
  const type = res.headers.get('content-type') || ''
  if (type.includes('application/json')) {
    try {
      return await res.json()
    } catch {
      return null
    }
  }
  return null
}

export function normaliseError(status, data) {
  const body = data && typeof data === 'object' ? data : {}
  return new ApiError({
    status,
    message: typeof body.message === 'string' && body.message ? body.message : defaultMessage(status),
    errors: body.errors && typeof body.errors === 'object' ? body.errors : {},
    conflicts: Array.isArray(body.conflicts) ? body.conflicts : [],
    data: body,
  })
}

function defaultMessage(status) {
  if (status === 0) return 'Network error'
  if (status === 401) return 'Unauthenticated.'
  if (status === 403) return 'This action is unauthorized.'
  if (status === 404) return 'Not found.'
  if (status === 419) return 'Session expired.'
  if (status === 429) return 'Too many attempts.'
  return 'Server error.'
}

export async function request(method, path, { body, query, signal, responseType = 'json', retry = true } = {}) {
  const upper = method.toUpperCase()
  const isWrite = WRITE_METHODS.includes(upper)
  if (isWrite) await ensureCsrf()

  const headers = {
    Accept: 'application/json',
    'Accept-Language': language,
    'X-Requested-With': 'XMLHttpRequest',
  }
  let payload
  if (body instanceof FormData) {
    payload = body // the browser sets the multipart boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const xsrf = readCookie('XSRF-TOKEN')
  if (isWrite && xsrf) headers['X-XSRF-TOKEN'] = xsrf

  let res
  try {
    res = await fetch(buildUrl(path, query), { method: upper, headers, body: payload, credentials: 'include', signal })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError({ status: 0, message: defaultMessage(0) })
  }

  // CSRF token mismatch: fetch a fresh cookie and try once more.
  if (res.status === 419 && isWrite && retry) {
    resetCsrf()
    return request(method, path, { body, query, signal, responseType, retry: false })
  }

  if (!res.ok) {
    const data = await parseBody(res)
    const error = normaliseError(res.status, data)
    if (res.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pilote:unauthenticated'))
    }
    throw error
  }

  if (responseType === 'blob') return res.blob()
  return parseBody(res)
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
  blob: (path, opts) => request('GET', path, { ...opts, responseType: 'blob' }),
}

export default api
