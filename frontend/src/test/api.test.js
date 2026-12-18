import { describe, expect, it } from 'vitest'
import { api, ApiError, setApiLanguage } from '../lib/api.js'
import { jsonResponse, mockFetch } from './utils.jsx'

describe('api client', () => {
  it('fetches the CSRF cookie once before the first write and sends the XSRF header', async () => {
    const fetchMock = mockFetch([
      ['GET /sanctum/csrf-cookie', () => {
        document.cookie = 'XSRF-TOKEN=abc%3D123; path=/'
        return new Response(null, { status: 204 })
      }],
      ['POST /api/login', { user: { id: 1 } }],
      ['POST /api/logout', () => new Response(null, { status: 204 })],
    ])

    await api.post('/login', { email: 'a@b.c', password: 'x' })
    await api.post('/logout')

    const urls = fetchMock.calls.map((c) => `${c.method} ${c.url}`)
    expect(urls).toEqual(['GET /sanctum/csrf-cookie', 'POST /api/login', 'POST /api/logout'])
    const login = fetchMock.calls[1].init
    expect(login.credentials).toBe('include')
    expect(login.headers['X-XSRF-TOKEN']).toBe('abc=123')
    expect(login.headers.Accept).toBe('application/json')
    expect(login.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(login.body)).toEqual({ email: 'a@b.c', password: 'x' })
  })

  it('does not ask for a CSRF cookie on reads and sends Accept-Language', async () => {
    const fetchMock = mockFetch([['GET /api/me', { user: null }]])
    setApiLanguage('ar')
    await api.get('/me')
    expect(fetchMock.calls).toHaveLength(1)
    expect(fetchMock.calls[0].init.headers['Accept-Language']).toBe('ar')
    expect(fetchMock.calls[0].init.credentials).toBe('include')
  })

  it('builds query strings and skips empty values', async () => {
    const fetchMock = mockFetch([['GET /api/students', { data: [] }]])
    await api.get('/students', { query: { q: 'AB12', status: '', page: 2, licence: null } })
    expect(fetchMock.calls[0].url).toBe('/api/students?q=AB12&page=2')
  })

  it('normalises 422 validation errors', async () => {
    mockFetch([
      ['POST /api/payments', [422, { message: 'Remaining balance: 1,500 MAD', errors: { amount_cents: ['Remaining balance: 1,500 MAD'] } }]],
    ])
    const err = await api.post('/payments', { amount_cents: 1 }).catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(422)
    expect(err.message).toBe('Remaining balance: 1,500 MAD')
    expect(err.errors).toEqual({ amount_cents: ['Remaining balance: 1,500 MAD'] })
    expect(err.field('amount_cents')).toBe('Remaining balance: 1,500 MAD')
    expect(err.field('method')).toBeNull()
  })

  it('normalises 409 conflicts and non JSON errors', async () => {
    mockFetch([
      ['POST /api/lessons/4/approve', [409, { message: 'Double booking', conflicts: ['vehicle'] }]],
      ['GET /api/broken', () => new Response('<html>oops</html>', { status: 500, headers: { 'Content-Type': 'text/html' } })],
    ])
    const conflict = await api.post('/lessons/4/approve', {}).catch((e) => e)
    expect(conflict.status).toBe(409)
    expect(conflict.conflicts).toEqual(['vehicle'])
    expect(conflict.errors).toEqual({})

    const broken = await api.get('/broken').catch((e) => e)
    expect(broken.status).toBe(500)
    expect(broken.message).toBe('Server error.')
  })

  it('turns a network failure into status 0', async () => {
    mockFetch([['GET /api/me', () => Promise.reject(new TypeError('Failed to fetch'))]])
    const err = await api.get('/me').catch((e) => e)
    expect(err.status).toBe(0)
  })

  it('retries once with a fresh CSRF cookie after a 419', async () => {
    let attempts = 0
    const fetchMock = mockFetch([
      ['POST /api/tickets', () => {
        attempts += 1
        return attempts === 1 ? jsonResponse({ message: 'CSRF token mismatch.' }, 419) : jsonResponse({ data: { id: 1 } }, 201)
      }],
    ])
    const res = await api.post('/tickets', { subject: 's', message: 'm' })
    expect(res).toEqual({ data: { id: 1 } })
    expect(fetchMock.calls.filter((c) => c.url === '/sanctum/csrf-cookie')).toHaveLength(2)
  })

  it('sends FormData as multipart without a JSON content type', async () => {
    const fetchMock = mockFetch([['POST /api/payments', [201, { data: { id: 3 } }]]])
    const fd = new FormData()
    fd.append('amount_cents', '100000')
    await api.post('/payments', fd)
    const call = fetchMock.calls.find((c) => c.url === '/api/payments')
    expect(call.init.body).toBe(fd)
    expect(call.init.headers['Content-Type']).toBeUndefined()
  })
})
