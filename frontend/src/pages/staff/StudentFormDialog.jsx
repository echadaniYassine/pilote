import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { errorText } from '../../lib/errors.js'
import { isEmail, fieldErrors } from '../../lib/validation.js'
import { useInstructors, useLicenceTypes } from '../../lib/hooks.js'
import { unwrap } from '../../lib/resource.js'
import Dialog from '../../components/Dialog.jsx'
import Button from '../../components/Button.jsx'
import { Input, Select } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'

const FIELDS = ['name', 'email', 'cin', 'phone', 'licence_type_id', 'instructor_id', 'status']

function initial(student) {
  return {
    name: student?.name ?? '',
    email: student?.email ?? '',
    cin: student?.cin ?? '',
    phone: student?.phone ?? '',
    licence_type_id: student?.licence_type?.id ? String(student.licence_type.id) : '',
    instructor_id: student?.instructor?.id ? String(student.instructor.id) : '',
    status: student?.status ?? 'active',
  }
}

/** Create (POST /students) or edit (PATCH /students/{id}) a student. */
export default function StudentFormDialog({ open, onClose, student, onSaved }) {
  const { t } = useTranslation()
  const editing = !!student
  const licences = useLicenceTypes()
  const instructors = useInstructors(open)
  const [form, setForm] = useState(() => initial(student))
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setForm(initial(student))
    setErrors({})
    setServerError('')
    onClose()
  }

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = t('errors.required')
    if (!form.email.trim()) e.email = t('errors.required')
    else if (!isEmail(form.email)) e.email = t('errors.email')
    if (!form.cin.trim()) e.cin = t('errors.required')
    if (!form.licence_type_id) e.licence_type_id = t('errors.required')
    return e
  }

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return
    const body = {
      name: form.name.trim(),
      email: form.email.trim(),
      cin: form.cin.trim().toUpperCase(),
      phone: form.phone.trim(),
      licence_type_id: Number(form.licence_type_id),
      instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
    }
    if (editing) body.status = form.status
    setBusy(true)
    try {
      const res = editing ? await api.patch(`/students/${student.id}`, body) : await api.post('/students', body)
      if (editing) onSaved?.(unwrap(res))
      else onSaved?.(unwrap(res?.student ?? res), res?.temporary_password ?? null)
      setErrors({})
    } catch (err) {
      if (err.status === 422) {
        setErrors(fieldErrors(err, FIELDS))
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={editing ? t('students.editTitle') : t('students.newTitle')}
      description={editing ? undefined : t('students.newSub')}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          <Button type="submit" form="student-form" loading={busy}>{editing ? t('common.save') : t('students.create')}</Button>
        </>
      }
    >
      <form id="student-form" noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {serverError ? <Alert tone="bad" role="alert" className="sm:col-span-2">{serverError}</Alert> : null}
        <Input label={t('students.name')} value={form.name} onChange={set('name')} error={errors.name} required autoComplete="off" data-autofocus />
        <Input label={t('students.email')} type="email" dir="ltr" value={form.email} onChange={set('email')} error={errors.email} required autoComplete="off" />
        <Input label={t('students.cin')} dir="ltr" value={form.cin} onChange={set('cin')} error={errors.cin} required autoComplete="off" />
        <Input label={t('students.phone')} type="tel" dir="ltr" value={form.phone} onChange={set('phone')} error={errors.phone} optional autoComplete="off" />
        <Select label={t('students.licence')} value={form.licence_type_id} onChange={set('licence_type_id')} error={errors.licence_type_id} required>
          <option value="">{t('students.chooseLicence')}</option>
          {licences.list.map((l) => (
            <option key={l.id} value={l.id}>{l.name ?? l.code}</option>
          ))}
        </Select>
        <Select label={t('students.instructor')} value={form.instructor_id} onChange={set('instructor_id')} error={errors.instructor_id} optional>
          <option value="">{t('students.noInstructor')}</option>
          {instructors.list.map((i) => (
            <option key={i.id} value={i.id}>{i.name}</option>
          ))}
        </Select>
        {editing ? (
          <Select label={t('students.status')} value={form.status} onChange={set('status')} error={errors.status}>
            {['active', 'completed', 'archived'].map((s) => (
              <option key={s} value={s}>{t(`status.${s}`)}</option>
            ))}
          </Select>
        ) : null}
      </form>
    </Dialog>
  )
}
