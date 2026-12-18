import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Permissions from '../pages/staff/Permissions.jsx'
import Users from '../pages/staff/Users.jsx'
import AuditLog from '../pages/staff/AuditLog.jsx'
import Settings from '../pages/staff/Settings.jsx'
import { jsonResponse, makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { ADMIN_PERMS, licenceTypes, page } from './fixtures.js'

const admin = makeUser({ id: 1, name: 'Admin Demo', role: 'admin', permissions: ADMIN_PERMS })

const matrix = {
  roles: ['admin', 'secretary', 'instructor', 'student'],
  permissions: [
    { name: 'users.manage', group: 'users' },
    { name: 'students.view_own', group: 'students' },
    { name: 'certificates.generate', group: 'certificates' },
    { name: 'audit.view', group: 'admin' },
  ],
  matrix: {
    admin: ['users.manage', 'certificates.generate', 'audit.view'],
    secretary: ['certificates.generate'],
    instructor: ['students.view_own'],
    student: ['students.view_own', 'certificates.generate'],
  },
  locked: { admin: ['users.manage', 'audit.view'] },
}

describe('permissions matrix', () => {
  it('shows locked boxes with a lock and a tooltip, and marks own-record permissions', async () => {
    mockFetch([['GET /api/permissions', matrix], ['GET /api/audit-logs', page([])]])
    renderWithProviders(<Permissions />, { user: admin })
    const locked = await screen.findByRole('img', { name: 'Admin: Manage users and roles · locked' })
    expect(locked).toHaveAttribute('data-locked', 'true')
    expect(locked.querySelector('svg')).toBeInTheDocument()
    expect(locked.parentElement).toHaveAccessibleDescription(/Locked: the admin cannot remove this/)
    expect(screen.getByRole('img', { name: 'Admin: See audit log · locked' })).toBeInTheDocument()
    // locked boxes are not checkboxes, so they cannot be unticked
    expect(screen.queryByRole('checkbox', { name: 'Admin: Manage users and roles' })).not.toBeInTheDocument()

    expect(screen.getByRole('checkbox', { name: 'Student: See own student files · own records only' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Admin: Generate certificate' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Secretary: Manage users and roles' })).not.toBeChecked()
  })

  it('shows the unsaved-change notice and saves the changed role', async () => {
    const fetchMock = mockFetch([
      ['GET /api/permissions', matrix],
      ['GET /api/audit-logs', page([])],
      ['PUT /api/roles/secretary/permissions', (url, init) => ({ ...matrix, matrix: { ...matrix.matrix, secretary: JSON.parse(init.body).permissions } })],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Permissions />, { user: admin })
    const save = await screen.findByRole('button', { name: 'Save changes' })
    expect(save).toBeDisabled()

    await user.click(screen.getByRole('checkbox', { name: 'Secretary: Generate certificate' }))
    await user.click(screen.getByRole('checkbox', { name: 'Secretary: See audit log' }))
    expect(screen.getByText('Unsaved changes: 2')).toBeInTheDocument()
    expect(screen.getByText('Secretary · − Generate certificate')).toBeInTheDocument()
    expect(screen.getByText('Secretary · + See audit log')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.queryByText(/Unsaved changes/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Secretary: See audit log' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.queryByText(/Unsaved changes/)).not.toBeInTheDocument())
    const put = fetchMock.calls.find((c) => c.method === 'PUT')
    expect(put.url).toBe('/api/roles/secretary/permissions')
    expect(JSON.parse(put.init.body)).toEqual({ permissions: ['audit.view', 'certificates.generate'] })
    expect(screen.getByRole('checkbox', { name: 'Secretary: See audit log' })).toBeChecked()
  })

  it('shows the server refusal when a locked permission is removed anyway', async () => {
    mockFetch([
      ['GET /api/permissions', matrix],
      ['GET /api/audit-logs', page([])],
      ['PUT /api/roles/secretary/permissions', [422, { message: 'Invalid', errors: { permissions: ['The admin cannot remove locked permissions.'] } }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Permissions />, { user: admin })
    await user.click(await screen.findByRole('checkbox', { name: 'Secretary: See audit log' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The admin cannot remove locked permissions.')
  })
})

describe('users', () => {
  it('creates a staff account and shows the temporary password', async () => {
    const fetchMock = mockFetch([
      ['GET /api/users', page([admin])],
      ['POST /api/users', [201, { user: { id: 9, name: 'Karim Idrissi', email: 'karim@demo.pilote', role: 'instructor' }, temporary_password: 'Tmp-k4r1m' }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Users />, { user: admin })
    expect(await screen.findByText('(you)')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete Admin Demo' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'New staff account' }))
    const dialog = screen.getByRole('dialog', { name: 'Create a staff account' })
    await user.type(within(dialog).getByLabelText(/Full name/), 'Karim Idrissi')
    await user.type(within(dialog).getByLabelText(/Email/), 'karim@demo.pilote')
    await user.selectOptions(within(dialog).getByLabelText(/Role/), 'instructor')
    await user.click(within(dialog).getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Tmp-k4r1m')).toBeInTheDocument()
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'POST').init.body)).toEqual({ name: 'Karim Idrissi', email: 'karim@demo.pilote', role: 'instructor' })
  })
})

describe('audit log', () => {
  it('lists actions with old and new values', async () => {
    mockFetch([
      ['GET /api/audit-logs', page([{ id: 1, user: { id: 2, name: 'Nadia Secrétaire' }, action: 'payment.verified', subject_type: 'payment', subject_id: 14, old_values: { status: 'pending' }, new_values: { status: 'valid' }, created_at: '2026-12-18T14:02:00+01:00' }])],
      ['GET /api/users', page([])],
    ])
    renderWithProviders(<AuditLog />, { user: admin })
    expect(await screen.findByText('Nadia Secrétaire')).toBeInTheDocument()
    const table = screen.getByRole('table')
    expect(within(table).getByText('Payment validated')).toBeInTheDocument()
    expect(within(table).getByText('payment #14')).toBeInTheDocument()
    expect(within(table).getByLabelText('before')).toHaveTextContent('pending')
    expect(within(table).getByLabelText('after')).toHaveTextContent('valid')
  })
})

describe('settings', () => {
  it('saves licence hours and the price in centimes, and shows SMS/WhatsApp as disabled', async () => {
    const fetchMock = mockFetch([
      ['GET /api/settings', { school: { name: 'Auto-école Atlas (démo)', city: 'Casablanca', address: '', phone: '' }, required_documents: [{ type: 'id_card', label: 'ID card' }], certificate: { school_name: 'Atlas', wording: 'Texte', stamp_text: 'Cachet', has_logo: false, has_signature: true }, channels: { email: true, sms: false, whatsapp: false } }],
      ['GET /api/licence-types', () => jsonResponse(licenceTypes)],
      ['PUT /api/licence-types/2', { id: 2 }],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Settings />, { user: admin })
    const save = await screen.findByRole('button', { name: 'Save licence B' })
    const form = save.closest('form')
    const price = within(form).getByLabelText('Price (MAD)')
    expect(price).toHaveValue('3500')
    await user.clear(price)
    await user.type(price, '3 600,50')
    await user.click(save)
    await waitFor(() => expect(fetchMock.calls.some((c) => c.method === 'PUT')).toBe(true))
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'PUT').init.body)).toEqual({ theory_hours: 20, practice_hours: 20, price_cents: 360050 })
    expect(screen.getByRole('checkbox', { name: 'SMS (not available)' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'WhatsApp (not available)' })).not.toBeChecked()
  })
})
