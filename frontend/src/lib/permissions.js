// "Own record" permissions: granted, but limited by a Laravel policy
// (instructor = his students, student = himself). Not editable here.
const OWN_FOR_STUDENT = ['documents.upload', 'payments.upload_receipt', 'certificates.generate', 'tickets.create', 'lessons.request']

export function isOwnScoped(permission, role) {
  if (permission.endsWith('_own')) return true
  return role === 'student' && OWN_FOR_STUDENT.includes(permission)
}

export function permKey(name) {
  return name.replace(/\./g, '_')
}

/** Differences between the saved matrix and the draft: [{ role, permission, granted }]. */
export function diffMatrix(saved, draft, roles) {
  const out = []
  roles.forEach((role) => {
    const before = new Set(saved[role] ?? [])
    const after = new Set(draft[role] ?? [])
    after.forEach((p) => !before.has(p) && out.push({ role, permission: p, granted: true }))
    before.forEach((p) => !after.has(p) && out.push({ role, permission: p, granted: false }))
  })
  return out
}
