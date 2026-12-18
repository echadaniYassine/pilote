import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { AuthProvider } from '../auth/AuthContext.jsx'
import { ToastProvider } from '../components/Toast.jsx'
import { GuestOnly, RequireAuth } from '../auth/guards.jsx'
import Login from '../pages/auth/Login.jsx'
import ChangePassword from '../pages/auth/ChangePassword.jsx'
import { makeUser, mockFetch } from './utils.jsx'

function renderLogin() {
  return render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />
            <Route path="/" element={<RequireAuth><p>Home page</p></RequireAuth>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>,
  )
}

describe('login', () => {
  it('validates the fields before calling the API', async () => {
    const fetchMock = mockFetch([['GET /api/me', [401, { message: 'Unauthenticated.' }]]])
    const user = userEvent.setup()
    renderLogin()
    await user.click(await screen.findByRole('button', { name: 'Sign in' }))

    const email = screen.getByLabelText(/Email/)
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('This field is required.')
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('aria-invalid', 'true')

    await user.type(email, 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.url === '/api/login')).toBe(false)
  })

  it('shows the server error on the email field', async () => {
    mockFetch([
      ['GET /api/me', [401, { message: 'Unauthenticated.' }]],
      ['POST /api/login', [422, { message: 'These credentials do not match our records.', errors: { email: ['These credentials do not match our records.'] } }]],
    ])
    const user = userEvent.setup()
    renderLogin()
    await user.type(await screen.findByLabelText(/Email/), 'salma@demo.pilote')
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('These credentials do not match our records.')).toBeInTheDocument()
    expect(screen.getByLabelText(/Email/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a rate limit message', async () => {
    mockFetch([
      ['GET /api/me', [401, {}]],
      ['POST /api/login', [429, { message: 'Too Many Attempts.' }]],
    ])
    const user = userEvent.setup()
    renderLogin()
    await user.type(await screen.findByLabelText(/Email/), 'salma@demo.pilote')
    await user.type(screen.getByLabelText(/^Password/), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
  })

  it('sends a user with a temporary password to the forced password change', async () => {
    const fetchMock = mockFetch([
      ['GET /api/me', [401, {}]],
      ['POST /api/login', { user: makeUser({ must_change_password: true }) }],
      ['PUT /api/me/password', { message: 'ok' }],
    ])
    const user = userEvent.setup()
    renderLogin()
    await user.type(await screen.findByLabelText(/Email/), 'salma@demo.pilote')
    await user.type(screen.getByLabelText(/^Password/), 'Temp-1234')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Current password/), 'Temp-1234')
    await user.type(screen.getByLabelText(/^New password/), 'short')
    await user.type(screen.getByLabelText(/Confirm new password/), 'different')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('The password must be at least 8 characters.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/^New password/))
    await user.type(screen.getByLabelText(/^New password/), 'A-good-password-9')
    await user.clear(screen.getByLabelText(/Confirm new password/))
    await user.type(screen.getByLabelText(/Confirm new password/), 'A-good-password-9')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Home page')).toBeInTheDocument()
    const put = fetchMock.calls.find((c) => c.url === '/api/me/password')
    expect(JSON.parse(put.init.body)).toEqual({ current_password: 'Temp-1234', password: 'A-good-password-9', password_confirmation: 'A-good-password-9' })
    vi.restoreAllMocks()
  })
})
