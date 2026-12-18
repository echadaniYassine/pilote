import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SupportButton from '../pages/student/SupportButton.jsx'
import StaffSupport from '../pages/staff/Support.jsx'
import CertificatePanel from '../pages/shared/CertificatePanel.jsx'
import { makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { page, SECRETARY_PERMS, student, STUDENT_PERMS } from './fixtures.js'

const ticket = {
  id: 3,
  student: { id: 12, name: 'Salma Bennani' },
  subject: 'Change my lesson time',
  message: 'Can I move Tuesday 10:00 to 15:00?',
  status: 'open',
  replies: [],
  created_at: '2026-12-17T10:00:00+01:00',
}

describe('support', () => {
  it('lets a student open a ticket from the floating button', async () => {
    const fetchMock = mockFetch([['POST /api/tickets', [201, ticket]]])
    const user = userEvent.setup()
    renderWithProviders(<SupportButton />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    const fab = screen.getByRole('button', { name: 'Contact support' })
    await user.click(fab)
    const dialog = screen.getByRole('dialog', { name: 'New ticket' })
    expect(within(dialog).getByLabelText(/Subject/)).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Send' }))
    expect(within(dialog).getAllByText('This field is required.')).toHaveLength(2)
    await user.type(within(dialog).getByLabelText(/Subject/), ticket.subject)
    await user.type(within(dialog).getByLabelText(/Message/), ticket.message)
    await user.click(within(dialog).getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fab).toHaveFocus()
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'POST').init.body)).toEqual({ subject: ticket.subject, message: ticket.message })
  })

  it('is not shown to staff', () => {
    mockFetch([])
    renderWithProviders(<SupportButton />, { user: makeUser({ role: 'secretary', permissions: SECRETARY_PERMS }) })
    expect(screen.queryByRole('button', { name: 'Contact support' })).not.toBeInTheDocument()
  })

  it('traps focus in the dialog and closes on Escape', async () => {
    mockFetch([])
    const user = userEvent.setup()
    renderWithProviders(<SupportButton />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    await user.click(screen.getByRole('button', { name: 'Contact support' }))
    const dialog = screen.getByRole('dialog', { name: 'New ticket' })
    for (let i = 0; i < 8; i += 1) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Contact support' })).toHaveFocus()
  })

  it('lets the secretary reply to a ticket', async () => {
    const fetchMock = mockFetch([
      ['GET /api/tickets', page([ticket])],
      ['GET /api/tickets/3', ticket],
      ['POST /api/tickets/3/replies', [201, { ...ticket, status: 'answered', replies: [{ id: 1, author: { id: 2, name: 'Nadia', role: 'secretary' }, message: 'Yes, done.', created_at: '2026-12-17T11:00:00+01:00' }] }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StaffSupport />, { user: makeUser({ role: 'secretary', permissions: SECRETARY_PERMS }) })
    await user.click(await screen.findByRole('button', { name: 'Change my lesson time' }))
    const panel = await screen.findByRole('complementary', { name: 'Ticket' })
    expect(within(panel).getByText(ticket.message)).toBeInTheDocument()
    await user.type(within(panel).getByLabelText(/Reply/), 'Yes, done.')
    await user.click(within(panel).getByRole('button', { name: 'Send reply' }))
    expect(await within(panel).findByText('Yes, done.')).toBeInTheDocument()
    expect(within(panel).getByText('Answered')).toBeInTheDocument()
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'POST').init.body)).toEqual({ message: 'Yes, done.' })
  })
})

describe('certificate', () => {
  it('lists what is missing when not eligible', async () => {
    mockFetch([['GET /api/students/12/certificate', { eligible: false, missing: ['practice_hours', 'file_incomplete'], data: { student_name: 'Salma Bennani', cin: 'AB123456', licence_code: 'B', school_name: 'Atlas (démo)', theory_hours: 20, practice_hours: 9 } }]])
    renderWithProviders(<CertificatePanel student={student()} canGenerate />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    expect(await screen.findByText('Practice hours are not complete.')).toBeInTheDocument()
    expect(screen.getByText('The file is not complete (documents to verify).')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Download the PDF' })).not.toBeInTheDocument()
    expect(screen.getByText('Attestation de fin de formation')).toBeInTheDocument()
    expect(screen.getByText('Document de démonstration, non officiel')).toBeInTheDocument()
  })

  it('offers the PDF download when eligible', async () => {
    mockFetch([['GET /api/students/12/certificate', { eligible: true, missing: [], data: { student_name: 'Salma Bennani', cin: 'AB123456', licence_code: 'B', school_name: 'Atlas (démo)', theory_hours: 20, practice_hours: 20, training_start: '2026-10-14', training_end: '2026-12-18', issued_at: '2026-12-18' } }]])
    renderWithProviders(<CertificatePanel student={student({ hours: { theory_done: 20, theory_required: 20, practice_done: 20, practice_required: 20 }, file_complete: true })} canGenerate />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    expect(await screen.findByRole('link', { name: 'Download the PDF' })).toHaveAttribute('href', '/api/students/12/certificate/pdf')
    expect(screen.getByText('14/10/2026')).toBeInTheDocument()
  })
})
