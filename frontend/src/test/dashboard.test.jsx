import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminDashboard from '../pages/staff/AdminDashboard.jsx'
import StudentDashboard from '../pages/student/Dashboard.jsx'
import ExamsPanel from '../pages/shared/ExamsPanel.jsx'
import { makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { ADMIN_PERMS, page, SECRETARY_PERMS, student, STUDENT_PERMS } from './fixtures.js'
import { localIso } from '../lib/lessons.js'

describe('admin dashboard', () => {
  it('shows the KPIs and pending counts', async () => {
    mockFetch([
      ['GET /api/dashboard', { students_count: 42, active_students: 30, verified_revenue_cents: 9850000, lessons_this_week: 37, pass_rate: { theory: 80, practical: 62.5, overall: 71.4 }, pending: { payments: 5, documents: 3, lessons: 2, tickets: 1 } }],
    ])
    renderWithProviders(<AdminDashboard />, { user: makeUser({ role: 'admin', permissions: ADMIN_PERMS }) })
    expect(await screen.findByText('98,500 MAD')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('71 %')).toBeInTheDocument()
    expect(screen.getByText('Theory 80 % · Practical 63 %')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /5\s*receipts to verify/ })).toHaveAttribute('href', '/payments')
  })

  it('shows a dash when there is no pass rate yet', async () => {
    mockFetch([['GET /api/dashboard', { data: { students_count: 0, verified_revenue_cents: 0, lessons_this_week: 0, pass_rate: { theory: null, practical: null, overall: null }, pending: {} } }]])
    renderWithProviders(<AdminDashboard />, { user: makeUser({ role: 'admin', permissions: ADMIN_PERMS }) })
    expect(await screen.findByText('0 MAD')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

describe('student dashboard', () => {
  it('shows balance, next lesson, next exam and the to-do list', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 9, 0) })
    mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/lessons', page([
        { id: 1, type: 'practice', status: 'approved', starts_at: localIso('2026-12-22', '10:00'), ends_at: localIso('2026-12-22', '11:00'), student: { id: 12, name: 'Salma' } },
        { id: 2, type: 'practice', status: 'requested', starts_at: localIso('2026-12-23', '15:00'), ends_at: localIso('2026-12-23', '16:00'), student: { id: 12, name: 'Salma' } },
      ])],
      ['GET /api/students/12/exams', { data: [{ id: 1, student_id: 12, type: 'theory', date: '2027-01-11', result: 'pending', attempt: 1 }] }],
      ['GET /api/students/12/documents', {
        data: [{ id: 3, type: 'medical_certificate', status: 'rejected', created_at: '2026-12-01' }],
        required: [{ type: 'medical_certificate', label: 'Medical certificate', status: 'rejected' }, { type: 'id_card', label: 'ID card', status: 'valid' }],
      }],
    ])
    renderWithProviders(<StudentDashboard />, { user: makeUser({ name: 'Salma Bennani', permissions: STUDENT_PERMS }) })
    expect(await screen.findByRole('heading', { name: 'Hello, Salma' })).toBeInTheDocument()
    expect(screen.getByText('1,500 MAD')).toBeInTheDocument()
    expect(await screen.findByText('Tue 22/12 · 10:00–11:00')).toBeInTheDocument()
    expect(await screen.findByText('11/01/2027')).toBeInTheDocument()
    expect(await screen.findByText('Medical certificate rejected, upload again')).toBeInTheDocument()
    expect(screen.getByText(/Lesson request pending approval/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Theory' })).toHaveAttribute('aria-valuenow', '14')
    vi.useRealTimers()
  })
})

describe('exam results', () => {
  it('records an exam result for a student', async () => {
    const fetchMock = mockFetch([
      ['GET /api/students/12/exams', { data: [{ id: 1, student_id: 12, type: 'theory', date: '2026-11-20', result: 'failed', attempt: 1 }] }],
      ['POST /api/exams', [201, { data: { id: 2 } }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<ExamsPanel studentId={12} canRecord />, { user: makeUser({ role: 'secretary', permissions: SECRETARY_PERMS }) })
    expect(within(await screen.findByRole('table')).getByText('Failed')).toBeInTheDocument()
    const form = screen.getByRole('heading', { name: 'Add an exam' }).closest('section')
    await user.click(within(form).getByRole('button', { name: 'Add exam' }))
    expect(within(form).getByText('This field is required.')).toBeInTheDocument()
    await user.type(within(form).getByLabelText(/Date/), '2027-01-11')
    await user.click(within(form).getByRole('radio', { name: 'Practical exam' }))
    await user.selectOptions(within(form).getByLabelText(/Result/), 'passed')
    await user.click(within(form).getByRole('button', { name: 'Add exam' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.method === 'POST')).toBe(true))
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'POST').init.body)).toEqual({ student_id: 12, type: 'practical', date: '2027-01-11', result: 'passed' })
  })
})
