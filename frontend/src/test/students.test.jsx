import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Students from '../pages/staff/Students.jsx'
import StudentDetail from '../pages/staff/StudentDetail.jsx'
import StudentDocuments from '../pages/student/Documents.jsx'
import { makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { licenceTypes, page, SECRETARY_PERMS, student, STUDENT_PERMS } from './fixtures.js'

const secretary = makeUser({ role: 'secretary', permissions: SECRETARY_PERMS })

describe('students list', () => {
  it('lists students and searches by name or CIN', async () => {
    const fetchMock = mockFetch([
      ['GET /api/licence-types', { data: licenceTypes }],
      ['GET /api/students', (url) => (url.includes('q=CD78') ? page([student({ id: 13, name: 'Youssef Alaoui', cin: 'CD789012' })]) : page([student()]))],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Students />, { user: secretary })
    expect(await screen.findByRole('link', { name: 'Salma Bennani' })).toHaveAttribute('href', '/students/12')
    expect(screen.getByText('1,500 MAD')).toBeInTheDocument()
    expect(screen.getByText('Incomplete')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search students'), 'CD78')
    expect(await screen.findByRole('link', { name: 'Youssef Alaoui' })).toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.url.includes('/api/students?q=CD78'))).toBe(true)
  })

  it('creates a student and shows the temporary password once', async () => {
    const fetchMock = mockFetch([
      ['GET /api/licence-types', { data: licenceTypes }],
      ['GET /api/instructors', { data: [{ id: 5, name: 'Karim Idrissi' }] }],
      ['GET /api/students', page([])],
      ['POST /api/students', [201, { student: student({ id: 40, name: 'Imane Tazi', email: 'imane@demo.pilote' }), temporary_password: 'Tmp-48sk2Q' }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<Students />, { user: secretary })
    await user.click(await screen.findByRole('button', { name: 'New student' }))
    const dialog = screen.getByRole('dialog', { name: 'Create a student account' })
    await user.click(within(dialog).getByRole('button', { name: 'Create account' }))
    expect(within(dialog).getByLabelText(/Full name/)).toHaveAttribute('aria-invalid', 'true')

    await user.type(within(dialog).getByLabelText(/Full name/), 'Imane Tazi')
    await user.type(within(dialog).getByLabelText(/Email/), 'imane@demo.pilote')
    await user.type(within(dialog).getByLabelText(/CIN/), 'ee345678')
    await user.selectOptions(within(dialog).getByLabelText(/Licence/), '2')
    await waitFor(() => expect(within(dialog).getByRole('option', { name: 'Karim Idrissi' })).toBeInTheDocument())
    await user.selectOptions(within(dialog).getByLabelText(/Instructor/), '5')
    await user.click(within(dialog).getByRole('button', { name: 'Create account' }))

    const done = await screen.findByRole('dialog', { name: 'Account created' })
    expect(within(done).getByText('Tmp-48sk2Q')).toBeInTheDocument()
    const post = fetchMock.calls.find((c) => c.method === 'POST' && c.url === '/api/students')
    expect(JSON.parse(post.init.body)).toEqual({ name: 'Imane Tazi', email: 'imane@demo.pilote', cin: 'EE345678', phone: '', licence_type_id: 2, instructor_id: 5 })
  })

  it('hides the create button without students.create', async () => {
    mockFetch([['GET /api/licence-types', { data: licenceTypes }], ['GET /api/students', page([student()])]])
    renderWithProviders(<Students />, { user: makeUser({ role: 'instructor', permissions: ['students.view_own'] }) })
    expect(await screen.findByRole('heading', { name: 'My students' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New student' })).not.toBeInTheDocument()
  })
})

describe('student documents', () => {
  const docs = {
    data: [
      { id: 1, student_id: 12, type: 'medical_certificate', original_name: 'medical.pdf', size: 214000, mime: 'application/pdf', status: 'pending', rejection_reason: null, verified_by: null, verified_at: null, download_url: '/api/documents/1/download', created_at: '2026-12-01T10:00:00+01:00' },
    ],
    required: [
      { type: 'id_card', label: 'ID card', status: 'missing' },
      { type: 'medical_certificate', label: 'Medical certificate', status: 'pending' },
    ],
  }

  it('lets staff reject a document only with a reason', async () => {
    const fetchMock = mockFetch([
      ['GET /api/students/12', { data: student() }],
      ['GET /api/students/12/documents', docs],
      ['POST /api/documents/1/verify', { data: { ...docs.data[0], status: 'rejected' } }],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StudentDetail />, { user: secretary, route: '/students/12?tab=documents', path: '/students/:id' })
    expect(await screen.findByText('Medical certificate')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    const dialog = screen.getByRole('dialog', { name: 'Reject: Medical certificate' })
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }))
    expect(within(dialog).getByText('This field is required.')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/Reason/), 'Blurry scan')
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const post = fetchMock.calls.find((c) => c.url === '/api/documents/1/verify')
    expect(JSON.parse(post.init.body)).toEqual({ status: 'rejected', reason: 'Blurry scan' })
  })

  it('blocks a file over 300 KB before sending it', async () => {
    const fetchMock = mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/students/12/documents', docs],
    ])
    const user = userEvent.setup({ applyAccept: false })
    renderWithProviders(<StudentDocuments />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    await user.click(await screen.findByRole('button', { name: 'Upload' }))
    const dialog = screen.getByRole('dialog', { name: 'Upload: ID card' })
    const big = new File(['x'], 'cin.jpg', { type: 'image/jpeg' })
    Object.defineProperty(big, 'size', { value: 400 * 1024 })
    await user.upload(within(dialog).getByLabelText(/File/), big)
    expect(within(dialog).getByRole('alert')).toHaveTextContent('This file is 400 KB. The maximum is 300 KB.')

    const exe = new File(['x'], 'cin.gif', { type: 'image/gif' })
    await user.upload(within(dialog).getByLabelText(/File/), exe)
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Only JPG, PNG or PDF files are accepted.')
    await user.click(within(dialog).getByRole('button', { name: 'Send' }))
    expect(fetchMock.calls.some((c) => c.method === 'POST')).toBe(false)
  })

  it('uploads a valid file as multipart with its type', async () => {
    const fetchMock = mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/students/12/documents', docs],
      ['POST /api/students/12/documents', [201, { data: { id: 2 } }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StudentDocuments />, { user: makeUser({ permissions: STUDENT_PERMS }) })
    await user.click(await screen.findByRole('button', { name: 'Upload' }))
    const dialog = screen.getByRole('dialog', { name: 'Upload: ID card' })
    await user.upload(within(dialog).getByLabelText(/File/), new File(['x'], 'cin.png', { type: 'image/png' }))
    await user.click(within(dialog).getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.method === 'POST' && c.url === '/api/students/12/documents')).toBe(true))
    const body = fetchMock.calls.find((c) => c.method === 'POST' && c.url === '/api/students/12/documents').init.body
    expect(body.get('type')).toBe('id_card')
    expect(body.get('file').name).toBe('cin.png')
  })
})
