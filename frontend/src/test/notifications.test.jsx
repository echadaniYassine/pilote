import { describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import NotificationBell from '../components/NotificationBell.jsx'
import ForgotPassword from '../pages/auth/ForgotPassword.jsx'
import ResetPassword from '../pages/auth/ResetPassword.jsx'
import { mockFetch, renderWithProviders } from './utils.jsx'

const notifications = {
  data: [
    { id: 'a1', type: 'payment_verified', data: { title: 'Payment verified', body: '1,000 MAD marked as valid.', link: '/payments' }, read_at: null, created_at: '2026-12-18T10:00:00+01:00' },
    { id: 'b2', type: 'lesson_approved', data: { title: 'Lesson approved', body: 'Tue 22/12 10:00', link: '/lessons' }, read_at: '2026-12-17T10:00:00+01:00', created_at: '2026-12-17T09:00:00+01:00' },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 10, total: 2, unread_count: 1 },
}

describe('notification bell', () => {
  it('shows the unread count, marks as read and follows the link', async () => {
    const fetchMock = mockFetch([
      ['GET /api/notifications', notifications],
      ['POST /api/notifications/a1/read', () => new Response(null, { status: 204 })],
    ])
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<NotificationBell />} />
          <Route path="/payments" element={<p>Payments page</p>} />
        </Routes>
      </MemoryRouter>,
    )
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    await user.click(bell)
    expect(bell).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('dialog', { name: 'Notifications' })
    await user.click(within(panel).getByRole('button', { name: /Payment verified/ }))
    expect(await screen.findByText('Payments page')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock.calls.some((c) => c.method === 'POST' && c.url === '/api/notifications/a1/read')).toBe(true))
  })

  it('closes with Escape and returns focus to the bell; marks all as read', async () => {
    const fetchMock = mockFetch([
      ['GET /api/notifications', notifications],
      ['POST /api/notifications/read-all', () => new Response(null, { status: 204 })],
    ])
    const user = userEvent.setup()
    render(<MemoryRouter><NotificationBell /></MemoryRouter>)
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    await user.click(bell)
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }))
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.url === '/api/notifications/read-all')).toBe(true)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bell).toHaveFocus()
  })
})

describe('password reset', () => {
  it('always confirms the forgot-password request', async () => {
    const fetchMock = mockFetch([['POST /api/forgot-password', { message: 'ok' }]])
    const user = userEvent.setup()
    renderWithProviders(<ForgotPassword />)
    await user.type(screen.getByLabelText(/Email/), 'nobody@demo.pilote')
    await user.click(screen.getByRole('button', { name: 'Send the link' }))
    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(JSON.parse(fetchMock.calls.find((c) => c.url === '/api/forgot-password').init.body)).toEqual({ email: 'nobody@demo.pilote' })
  })

  it('resets with the token from the link and goes back to sign in', async () => {
    const fetchMock = mockFetch([['POST /api/reset-password', { message: 'ok' }]])
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/reset-password?token=tok123&email=salma%40demo.pilote']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByLabelText(/Email/)).toHaveValue('salma@demo.pilote')
    await user.type(screen.getByLabelText(/^New password/), 'New-pass-2026')
    await user.type(screen.getByLabelText(/Confirm new password/), 'New-pass-2026')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(JSON.parse(fetchMock.calls.find((c) => c.url === '/api/reset-password').init.body)).toEqual({
      token: 'tok123', email: 'salma@demo.pilote', password: 'New-pass-2026', password_confirmation: 'New-pass-2026',
    })
  })

  it('shows an error when the link has no token', () => {
    mockFetch([])
    render(<MemoryRouter initialEntries={['/reset-password']}><Routes><Route path="/reset-password" element={<ResetPassword />} /></Routes></MemoryRouter>)
    expect(screen.getByRole('alert')).toHaveTextContent('This reset link is incomplete.')
  })
})
