import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Planner from '../pages/staff/Planner.jsx'
import StudentLessons from '../pages/student/Lessons.jsx'
import Vehicles from '../pages/staff/Vehicles.jsx'
import { jsonResponse, makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { ADMIN_PERMS, page, SECRETARY_PERMS, student, STUDENT_PERMS } from './fixtures.js'
import { localIso } from '../lib/lessons.js'

const secretary = makeUser({ role: 'secretary', permissions: SECRETARY_PERMS })

function lesson(overrides = {}) {
  return {
    id: 4,
    type: 'practice',
    status: 'requested',
    starts_at: localIso('2026-12-22', '10:00'),
    ends_at: localIso('2026-12-22', '11:00'),
    student: { id: 12, name: 'Salma Bennani' },
    instructor: null,
    vehicle: null,
    note: 'Parking please',
    refusal_reason: null,
    ...overrides,
  }
}

const instructors = { data: [{ id: 5, name: 'Karim Idrissi' }, { id: 6, name: 'Hind Berrada' }] }
const vehicles = page([{ id: 1, name: 'Dacia Logan A', plate: '12345-A-6', licence_type_code: 'B', status: 'active' }])

describe('planner', () => {
  it('shows double-booking conflicts from a 409 clearly', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 9, 0) })
    const fetchMock = mockFetch([
      ['GET /api/lessons', (url) => (url.includes('status=requested') ? page([lesson()]) : page([lesson({ id: 9, status: 'approved', instructor: { id: 5, name: 'Karim Idrissi' }, vehicle: { id: 1, name: 'Dacia Logan A', plate: '12345-A-6' }, student: { id: 13, name: 'Youssef Alaoui' } })]))],
      ['GET /api/instructors', instructors],
      ['GET /api/vehicles', vehicles],
      ['POST /api/lessons/4/approve', [409, { message: 'This slot is already booked.', conflicts: ['instructor', 'vehicle'] }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Planner />, { user: secretary })

    expect(await screen.findByRole('button', { name: /Y\. Alaoui/ })).toBeInTheDocument()
    const requests = screen.getByRole('region', { name: 'Lesson requests' })
    await within(requests).findByRole('option', { name: 'Karim Idrissi' })
    await user.click(within(requests).getByRole('button', { name: 'Approve' }))
    expect(within(requests).getByText('A vehicle is required for a practice lesson.')).toBeInTheDocument()

    await user.selectOptions(within(requests).getByLabelText(/Instructor/), '5')
    await user.selectOptions(within(requests).getByLabelText(/Vehicle/), '1')
    await user.click(within(requests).getByRole('button', { name: 'Approve' }))

    const alert = await within(requests).findByRole('alert')
    expect(alert).toHaveTextContent('Double booking: this slot is not free')
    expect(alert).toHaveTextContent('The instructor already has a lesson at this time.')
    expect(alert).toHaveTextContent('The vehicle is already booked at this time.')
    const post = fetchMock.calls.find((c) => c.url === '/api/lessons/4/approve')
    expect(JSON.parse(post.init.body)).toEqual({ instructor_id: 5, vehicle_id: 1 })
    expect(fetchMock.calls.some((c) => c.url.startsWith('/api/lessons?from=2026-12-21&to=2026-12-26'))).toBe(true)
    vi.useRealTimers()
  })

  it('refuses a request with a reason', async () => {
    const fetchMock = mockFetch([
      ['GET /api/lessons', (url) => (url.includes('status=requested') ? page([lesson()]) : page([]))],
      ['GET /api/instructors', instructors],
      ['GET /api/vehicles', vehicles],
      ['POST /api/lessons/4/refuse', { data: lesson({ status: 'refused' }) }],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Planner />, { user: secretary })
    const requests = await screen.findByRole('region', { name: 'Lesson requests' })
    await user.click(await within(requests).findByRole('button', { name: 'Refuse…' }))
    const dialog = screen.getByRole('dialog', { name: /Refuse the request from Salma Bennani/ })
    await user.type(within(dialog).getByLabelText(/Reason/), 'No instructor that day')
    await user.click(within(dialog).getByRole('button', { name: 'Refuse…' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.url === '/api/lessons/4/refuse')).toBe(true))
    expect(JSON.parse(fetchMock.calls.find((c) => c.url === '/api/lessons/4/refuse').init.body)).toEqual({ reason: 'No instructor that day' })
  })

  it('is read only for an instructor', async () => {
    const fetchMock = mockFetch([['GET /api/lessons', page([])]])
    renderWithProviders(<Planner />, { user: makeUser({ role: 'instructor', permissions: ['schedule.view_own', 'students.view_own'] }) })
    expect(await screen.findByRole('heading', { name: 'My schedule' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New lesson' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Lesson requests' })).not.toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.url.includes('/api/instructors'))).toBe(false)
  })
})

describe('student lesson request', () => {
  it('requests a free slot with a note', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 7, 0) })
    const fetchMock = mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/lessons', page([])],
      ['GET /api/lessons/free-slots', () => jsonResponse([
        { starts_at: localIso('2026-12-21', '08:00'), ends_at: localIso('2026-12-21', '09:00'), available: false },
        { starts_at: localIso('2026-12-21', '09:00'), ends_at: localIso('2026-12-21', '10:00'), available: true },
      ])],
      ['POST /api/lessons/requests', [201, { data: lesson() }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StudentLessons />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    expect(await screen.findByText('Practice · 11 h remaining')).toBeInTheDocument()
    const booked = await screen.findByRole('button', { name: /08:00/ })
    expect(booked).toBeDisabled()
    expect(booked).toHaveTextContent('Booked')

    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a free slot first.')

    await user.click(screen.getByRole('button', { name: /09:00/ }))
    await user.type(screen.getByLabelText(/Note/), 'Parking please')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.url === '/api/lessons/requests')).toBe(true))
    const body = JSON.parse(fetchMock.calls.find((c) => c.url === '/api/lessons/requests').init.body)
    expect(body).toEqual({ starts_at: localIso('2026-12-21', '09:00'), note: 'Parking please' })
    expect(fetchMock.calls.some((c) => c.url === '/api/lessons/free-slots?date=2026-12-21')).toBe(true)
    vi.useRealTimers()
  })
})

describe('vehicles', () => {
  it('adds a vehicle', async () => {
    const fetchMock = mockFetch([
      ['GET /api/vehicles', page([])],
      ['GET /api/licence-types', { data: [{ id: 2, code: 'B', name: 'Licence B' }] }],
      ['POST /api/vehicles', [201, { data: { id: 3 } }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Vehicles />, { user: makeUser({ role: 'admin', permissions: ADMIN_PERMS }) })
    expect(await screen.findByText('No vehicles yet.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add vehicle' }))
    const dialog = screen.getByRole('dialog', { name: 'New vehicle' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Dacia Logan C')
    await user.type(within(dialog).getByLabelText(/Plate/), '99999-A-1')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.method === 'POST')).toBe(true))
    expect(JSON.parse(fetchMock.calls.find((c) => c.method === 'POST').init.body)).toEqual({ name: 'Dacia Logan C', plate: '99999-A-1', licence_type_code: 'B', status: 'active' })
  })
})
