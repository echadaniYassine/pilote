import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StudentPayments from '../pages/student/Payments.jsx'
import PaymentsQueue from '../pages/staff/PaymentsQueue.jsx'
import { makeUser, mockFetch, renderWithProviders } from './utils.jsx'
import { page, SECRETARY_PERMS, student, STUDENT_PERMS } from './fixtures.js'

const studentUser = makeUser({ permissions: STUDENT_PERMS })
const secretary = makeUser({ role: 'secretary', permissions: SECRETARY_PERMS })

function payment(overrides = {}) {
  return {
    id: 1,
    student: { id: 12, name: 'Salma Bennani', cin: 'AB123456' },
    amount_cents: 100000,
    method: 'transfer',
    source: 'online',
    status: 'pending',
    rejection_reason: null,
    has_receipt: true,
    receipt_url: '/api/payments/1/receipt',
    verified_by: null,
    verified_at: null,
    created_at: '2026-12-02T10:00:00+01:00',
    ...overrides,
  }
}

describe('student payment form', () => {
  it('shows the server overpayment message on the amount field', async () => {
    const fetchMock = mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/payments', page([payment({ status: 'valid', id: 7, amount_cents: 200000, source: 'in_person', method: 'cash', has_receipt: false })])],
      ['POST /api/payments', [422, { message: 'Remaining balance: 1,200 MAD', errors: { amount_cents: ['Remaining balance: 1,200 MAD'] } }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StudentPayments />, { user: studentUser })

    expect(await screen.findByText('2,000 MAD')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Printable receipt' })).toHaveAttribute('href', '/api/payments/7/printable')

    await user.type(screen.getByLabelText(/Amount \(MAD\)/), '1 400,50')
    await user.upload(screen.getByLabelText(/Receipt/), new File(['x'], 'recu.jpg', { type: 'image/jpeg' }))
    await user.click(screen.getByRole('button', { name: 'Send for verification' }))

    const amount = screen.getByLabelText(/Amount \(MAD\)/)
    await waitFor(() => expect(amount).toHaveAttribute('aria-invalid', 'true'))
    expect(amount).toHaveAccessibleDescription(expect.stringContaining('Remaining balance: 1,200 MAD'))

    const post = fetchMock.calls.find((c) => c.method === 'POST' && c.url === '/api/payments')
    expect(post.init.body.get('amount_cents')).toBe('140050')
    expect(post.init.body.get('method')).toBe('transfer')
    expect(post.init.body.get('file').name).toBe('recu.jpg')
  })

  it('checks the amount and receipt before sending', async () => {
    const fetchMock = mockFetch([
      ['GET /api/me/student', { data: student() }],
      ['GET /api/payments', page([])],
    ])
    const user = userEvent.setup()
    renderWithProviders(<StudentPayments />, { user: studentUser })
    await user.type(await screen.findByLabelText(/Amount \(MAD\)/), '2000')
    await user.click(screen.getByRole('button', { name: 'Send for verification' }))
    expect(screen.getByText('Amount too high. Remaining balance: 1,500 MAD.')).toBeInTheDocument()
    expect(screen.getByText('Choose a file.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/Amount \(MAD\)/))
    await user.type(screen.getByLabelText(/Amount \(MAD\)/), '12abc')
    await user.click(screen.getByRole('button', { name: 'Send for verification' }))
    expect(screen.getByText(/Enter an amount in MAD/)).toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.method === 'POST')).toBe(false)
  })
})

describe('payment verification queue', () => {
  it('requires a reason to reject and validates a pending payment', async () => {
    const fetchMock = mockFetch([
      ['GET /api/payments', (url) => (url.includes('per_page=1') ? page([payment()], { total: 2 }) : page([payment(), payment({ id: 2, student: { id: 13, name: 'Youssef Alaoui', cin: 'CD789012' } })]))],
      ['GET /api/students/12', { data: student() }],
      ['GET /api/payments/1/receipt', () => new Response('img', { status: 200, headers: { 'Content-Type': 'image/jpeg' } })],
      ['POST /api/payments/1/verify', { data: payment({ status: 'valid' }) }],
    ])
    const user = userEvent.setup()
    renderWithProviders(<PaymentsQueue />, { user: secretary })

    expect(await screen.findByRole('tab', { name: /Pending.*2/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(await screen.findByRole('button', { name: 'Salma Bennani' }))
    const panel = screen.getByRole('complementary', { name: 'Payment details' })
    expect(await within(panel).findByRole('img', { name: 'Uploaded payment receipt' })).toBeInTheDocument()
    expect(within(panel).getByText('1,500 MAD')).toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Reject' }))
    expect(within(panel).getByText('Give a reason to reject this payment.')).toBeInTheDocument()
    expect(fetchMock.calls.some((c) => c.url.endsWith('/verify'))).toBe(false)

    await user.click(within(panel).getByRole('button', { name: 'Valid' }))
    await waitFor(() => expect(fetchMock.calls.some((c) => c.url === '/api/payments/1/verify')).toBe(true))
    const post = fetchMock.calls.find((c) => c.url === '/api/payments/1/verify')
    expect(JSON.parse(post.init.body)).toEqual({ status: 'valid' })
    expect(await screen.findByText('Payment marked as valid.')).toBeInTheDocument()
  })

  it('records an in-person payment for a searched student', async () => {
    const fetchMock = mockFetch([
      ['GET /api/payments', page([])],
      ['GET /api/students', page([student()])],
      ['POST /api/payments/in-person', [201, { data: payment({ status: 'valid', source: 'in_person' }) }]],
    ])
    const user = userEvent.setup()
    renderWithProviders(<PaymentsQueue />, { user: secretary })
    await user.click(await screen.findByRole('button', { name: 'Record in-person payment' }))
    const dialog = screen.getByRole('dialog', { name: 'Record an in-person payment' })
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    expect(within(dialog).getByText('Choose a student.')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Student'), 'AB12')
    await user.click(await within(dialog).findByRole('radio', { name: /Salma Bennani/ }))
    await user.type(within(dialog).getByLabelText(/Amount \(MAD\)/), '500')
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const post = fetchMock.calls.find((c) => c.url === '/api/payments/in-person')
    expect(JSON.parse(post.init.body)).toEqual({ student_id: 12, amount_cents: 50000, method: 'cash' })
  })
})
