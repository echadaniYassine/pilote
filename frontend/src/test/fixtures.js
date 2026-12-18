export const licenceTypes = [
  { id: 1, code: 'A', name: 'Licence A', theory_hours: 20, practice_hours: 20, price_cents: 250000 },
  { id: 2, code: 'B', name: 'Licence B', theory_hours: 20, practice_hours: 20, price_cents: 350000 },
]

export function student(overrides = {}) {
  return {
    id: 12,
    user_id: 30,
    name: 'Salma Bennani',
    email: 'salma@demo.pilote',
    cin: 'AB123456',
    phone: '0600000000',
    licence_type: { id: 2, code: 'B', name: 'Licence B' },
    status: 'active',
    instructor: { id: 5, name: 'Karim Idrissi' },
    file_complete: false,
    balance: { price_cents: 350000, paid_cents: 200000, remaining_cents: 150000 },
    hours: { theory_done: 14, theory_required: 20, practice_done: 9, practice_required: 20 },
    created_at: '2026-10-14T09:00:00+01:00',
    ...overrides,
  }
}

export function page(data, meta = {}) {
  return { data, links: {}, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length, ...meta } }
}

export const SECRETARY_PERMS = [
  'students.create', 'students.view_all', 'documents.verify', 'documents.upload', 'payments.verify', 'payments.record',
  'lessons.approve', 'schedule.view_all', 'exams.record', 'certificates.generate', 'tickets.answer',
]
export const ADMIN_PERMS = [...SECRETARY_PERMS, 'users.manage', 'settings.edit', 'vehicles.manage', 'dashboard.view', 'audit.view', 'permissions.manage']
export const STUDENT_PERMS = ['students.view_own', 'documents.upload', 'payments.upload_receipt', 'lessons.request', 'schedule.view_own', 'certificates.generate', 'tickets.create']
