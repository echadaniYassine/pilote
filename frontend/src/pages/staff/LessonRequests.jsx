import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { conflictMessages } from '../../lib/lessons.js'
import { formatDayLabel, formatTime } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import Button from '../../components/Button.jsx'
import { Select } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'
import ReasonDialog from '../../components/ReasonDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import cx from '../../components/cx.js'
import { useToast } from '../../components/toastContext.js'

/** Pending lesson requests with approve (instructor + vehicle) or refuse. */
export default function LessonRequests({ requests, instructors, vehicles, onChanged }) {
  const { t } = useTranslation()
  const [selectedId, setSelectedId] = useState(null)
  const selected = requests.find((r) => r.id === selectedId) ?? requests[0] ?? null

  return (
    <section aria-labelledby="req-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="req-title" className="text-title font-semibold">{t('planner.requests')}</h2>
        <span className="rounded-full bg-accent px-2 py-px text-tiny font-bold text-on-accent">{requests.length}</span>
      </div>
      {!requests.length ? <EmptyState icon="calendar" title={t('planner.noRequests')} /> : null}
      {requests.map((r) => (
        <RequestCard
          key={r.id}
          request={r}
          open={selected?.id === r.id}
          onOpen={() => setSelectedId(r.id)}
          instructors={instructors}
          vehicles={vehicles}
          onChanged={onChanged}
        />
      ))}
    </section>
  )
}

function RequestCard({ request, open, onOpen, instructors, vehicles, onChanged }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const toast = useToast()
  const [instructorId, setInstructorId] = useState(request.instructor?.id ? String(request.instructor.id) : '')
  const [vehicleId, setVehicleId] = useState(request.vehicle?.id ? String(request.vehicle.id) : '')
  const [errors, setErrors] = useState({})
  const [conflicts, setConflicts] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [refusing, setRefusing] = useState(false)
  const practice = request.type !== 'theory'
  const usable = vehicles.filter((v) => v.status === 'active')

  async function approve() {
    setError('')
    setConflicts(null)
    const v = {}
    if (!instructorId) v.instructor_id = t('errors.required')
    if (practice && !vehicleId) v.vehicle_id = t('planner.vehicleRequired')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      await api.post(`/lessons/${request.id}/approve`, { instructor_id: Number(instructorId), vehicle_id: vehicleId ? Number(vehicleId) : null })
      toast.success(t('planner.approved'))
      onChanged?.()
    } catch (err) {
      if (err.status === 409) setConflicts({ message: err.message, list: conflictMessages(t, err.conflicts) })
      else if (err.status === 422) {
        setErrors({ instructor_id: err.field('instructor_id') ?? undefined, vehicle_id: err.field('vehicle_id') ?? undefined })
        if (!err.field('instructor_id') && !err.field('vehicle_id')) setError(err.message)
      } else setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  const when = `${formatDayLabel(request.starts_at, lang)} · ${formatTime(request.starts_at, lang)}–${formatTime(request.ends_at, lang)}`
  return (
    <article className={cx('rounded-card border bg-surface p-3.5', open ? 'border-primary shadow-card ring-2 ring-primary-soft' : 'border-border')}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">
            <button type="button" onClick={onOpen} aria-expanded={open} className="text-start hover:underline">
              {request.student?.name}
            </button>
          </h3>
          <p className="text-meta text-muted">
            <span className="tabular">{when}</span> · {t(`lessons.types.${request.type}`)}
          </p>
        </div>
        <StatusBadge status="pending" />
      </div>
      {request.note ? <p className="mt-2 rounded-md bg-surface-2 px-2.5 py-1.5 text-meta">“{request.note}”</p> : null}
      {open ? (
        <div className="mt-3 flex flex-col gap-2.5">
          <Select label={t('planner.instructor')} value={instructorId} onChange={(e) => setInstructorId(e.target.value)} error={errors.instructor_id} required>
            <option value="">{t('planner.chooseInstructor')}</option>
            {instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </Select>
          <Select label={t('planner.vehicle')} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} error={errors.vehicle_id} required={practice} optional={!practice}>
            <option value="">{t('planner.chooseVehicle')}</option>
            {usable.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.plate}</option>)}
          </Select>
          {conflicts ? (
            <Alert tone="bad" role="alert" title={t('planner.conflictTitle')}>
              <ul className="list-disc ps-4">
                {(conflicts.list.length ? conflicts.list : [conflicts.message]).map((m) => <li key={m}>{m}</li>)}
              </ul>
              <p className="mt-1">{t('planner.conflictHelp')}</p>
            </Alert>
          ) : null}
          {error ? <Alert tone="bad" role="alert">{error}</Alert> : null}
          <div className="flex gap-2">
            <Button size="sm" variant="danger" className="flex-1" onClick={() => setRefusing(true)}>{t('planner.refuse')}</Button>
            <Button size="sm" variant="success" className="flex-1" loading={busy} onClick={approve}>{t('planner.approve')}</Button>
          </div>
        </div>
      ) : null}
      <ReasonDialog
        open={refusing}
        onClose={() => setRefusing(false)}
        title={t('planner.refuseTitle', { name: request.student?.name ?? '' })}
        description={when}
        label={t('planner.refuseReason')}
        confirmLabel={t('planner.refuse')}
        onConfirm={async (reason) => {
          await api.post(`/lessons/${request.id}/refuse`, { reason })
          toast.success(t('planner.refused'))
          onChanged?.()
        }}
      />
    </article>
  )
}
