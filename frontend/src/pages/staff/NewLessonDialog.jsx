import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { conflictMessages, localIso } from '../../lib/lessons.js'
import { errorText } from '../../lib/errors.js'
import { fieldErrors } from '../../lib/validation.js'
import Dialog from '../../components/Dialog.jsx'
import Button from '../../components/Button.jsx'
import { Input, Select } from '../../components/Field.jsx'
import RadioGroup from '../../components/RadioGroup.jsx'
import StudentPicker from '../../components/StudentPicker.jsx'
import Alert from '../../components/Alert.jsx'
import { useToast } from '../../components/toastContext.js'

/** Staff create an approved lesson directly (POST /lessons). */
export default function NewLessonDialog({ open, onClose, onDone, instructors, vehicles, defaultDate }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [student, setStudent] = useState(null)
  const [form, setForm] = useState({ type: 'practice', date: defaultDate, start: '10:00', end: '11:00', instructor_id: '', vehicle_id: '' })
  const [errors, setErrors] = useState({})
  const [conflicts, setConflicts] = useState(null)
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setStudent(null)
    setErrors({})
    setConflicts(null)
    setServerError('')
    onClose()
  }

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    setConflicts(null)
    const v = {}
    if (!student) v.student_id = t('payments.pickStudent')
    if (!form.date) v.date = t('errors.required')
    if (!form.start) v.start = t('errors.required')
    if (!form.end) v.end = t('errors.required')
    else if (form.start && form.end <= form.start) v.end = t('planner.endAfterStart')
    if (form.type === 'practice' && !form.vehicle_id) v.vehicle_id = t('planner.vehicleRequired')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      await api.post('/lessons', {
        student_id: student.id,
        type: form.type,
        starts_at: localIso(form.date, form.start),
        ends_at: localIso(form.date, form.end),
        instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
        vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : null,
      })
      toast.success(t('planner.created'))
      close()
      onDone?.()
    } catch (err) {
      if (err.status === 409) setConflicts(conflictMessages(t, err.conflicts).concat(err.conflicts?.length ? [] : [err.message]))
      else if (err.status === 422) {
        const fe = fieldErrors(err, ['student_id', 'type', 'instructor_id', 'vehicle_id'])
        if (err.field('starts_at')) fe.start = err.field('starts_at')
        if (err.field('ends_at')) fe.end = err.field('ends_at')
        setErrors(fe)
        if (!Object.keys(fe).length) setServerError(err.message)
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
      title={t('planner.newLesson')}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          <Button type="submit" form="new-lesson" loading={busy}>{t('common.create')}</Button>
        </>
      }
    >
      <form id="new-lesson" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        {conflicts ? (
          <Alert tone="bad" role="alert" title={t('planner.conflictTitle')}>
            <ul className="list-disc ps-4">{conflicts.map((m) => <li key={m}>{m}</li>)}</ul>
          </Alert>
        ) : null}
        <StudentPicker label={t('payments.student')} value={student} onChange={setStudent} error={errors.student_id} />
        <RadioGroup
          legend={t('planner.type')}
          value={form.type}
          onChange={(type) => setForm((f) => ({ ...f, type }))}
          options={[
            { value: 'practice', label: t('lessons.types.practice') },
            { value: 'theory', label: t('lessons.types.theory') },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label={t('planner.date')} type="date" value={form.date} onChange={set('date')} error={errors.date} required />
          <Input label={t('planner.start')} type="time" step="900" value={form.start} onChange={set('start')} error={errors.start} required />
          <Input label={t('planner.end')} type="time" step="900" value={form.end} onChange={set('end')} error={errors.end} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={t('planner.instructor')} value={form.instructor_id} onChange={set('instructor_id')} error={errors.instructor_id} optional>
            <option value="">{t('planner.chooseInstructor')}</option>
            {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </Select>
          <Select label={t('planner.vehicle')} value={form.vehicle_id} onChange={set('vehicle_id')} error={errors.vehicle_id} required={form.type === 'practice'} optional={form.type !== 'practice'}>
            <option value="">{t('planner.chooseVehicle')}</option>
            {vehicles.filter((v) => v.status === 'active').map((v) => <option key={v.id} value={v.id}>{v.name} · {v.plate}</option>)}
          </Select>
        </div>
      </form>
    </Dialog>
  )
}
