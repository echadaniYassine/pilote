import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { vi } from 'vitest'
import { AuthContext } from '../auth/context.js'
import { ToastProvider } from '../components/Toast.jsx'

export function jsonResponse(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Mock global fetch with a list of [matcher, response] routes.
 * matcher: "METHOD /path" (query string ignored) or a function(url, init).
 * response: object (200 JSON), or function(url, init) returning a Response or [status, body].
 */
export function mockFetch(routes) {
  const calls = []
  const fn = vi.fn(async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url
    const method = (init.method || 'GET').toUpperCase()
    calls.push({ url, method, init })
    const path = url.split('?')[0]
    for (const [matcher, response] of routes) {
      const ok = typeof matcher === 'function' ? matcher(url, init) : matcher === `${method} ${path}`
      if (!ok) continue
      let out = typeof response === 'function' ? await response(url, init) : response
      if (out instanceof Response) return out
      if (Array.isArray(out)) return jsonResponse(out[1], out[0])
      return jsonResponse(out)
    }
    if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
    return jsonResponse({ message: `No mock for ${method} ${path}` }, 404)
  })
  fn.calls = calls
  vi.stubGlobal('fetch', fn)
  return fn
}

export function makeUser(overrides = {}) {
  return {
    id: 1,
    name: 'Salma Bennani',
    email: 'salma@demo.pilote',
    locale: 'en',
    role: 'student',
    permissions: [],
    must_change_password: false,
    ...overrides,
  }
}

export function renderWithProviders(ui, { user = null, route = '/', path = '*', auth = {} } = {}) {
  const value = {
    user,
    loading: false,
    can: (...perms) => !!user && perms.some((p) => user.permissions.includes(p)),
    login: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
    setUser: vi.fn(),
    ...auth,
  }
  return render(
    <AuthContext.Provider value={value}>
      <ToastProvider>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path={path} element={ui} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </AuthContext.Provider>,
  )
}
