import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useInstructors, useVehicles } from '../../lib/hooks.js'
import { listOf } from '../../lib/resource.js'
import { formatDate, formatDayLabel, formatTime, isoDate, addDays, sameDay } from '../../lib/format.js'
import { lessonsByCell, plannerHours, VISIBLE_STATUSES, weekDays } from '../../lib/lessons.js'
import { errorText } from '../../lib/errors.js'
import { useNow } from '../../lib/useNow.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button, { IconButton } from '../../components/Button.jsx'
import Dialog from '../../components/Dialog.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import Alert from '../../components/Alert.jsx'
import Spinner from '../../components/Spinner.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import cx from '../../components/cx.js'
import { useToast } from '../../components/toastContext.js'
import LessonRequests from './LessonRequests.jsx'
import NewLessonDialog from './NewLessonDialog.jsx'

const EVENT_STYLES = {
  practice: 'border-primary bg-primary-soft text-primary',
  theory: 'border-accent bg-accent-soft text-accent',
  requested: 'border-dashed border-warning bg-warning-soft text-warning',
}

function shortName(name = '') {
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0].charAt(0)}. ${parts.slice(1).join(' ')}` : name
}

export default function Planner() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { can } = useAuth()
  const canApprove = can('lessons.approve')
  const readOnly = !canApprove
  const [anchor, setAnchor] = useState(() => new Date())
  const [openLesson, setOpenLesson] = useState(null)
  const [creating, setCreating] = useState(false)
  const days = useMemo(() => weekDays(anchor), [anchor])
  const from = isoDate(days[0])
  const to = isoDate(days[5])
  const week = useApi('/lessons', { from, to, per_page: 100 })
  const requests = useApi(canApprove ? '/lessons' : null, { status: 'requested', per_page: 50 })
  const instructors = useInstructors(canApprove)
  const vehicles = useVehicles(canApprove)

  const lessons = listOf(week.data).filter((l) => VISIBLE_STATUSES.includes(l.status))
  const cells = lessonsByCell(lessons)
  const hours = plannerHours(lessons)
  const today = useNow()

  const reloadAll = () => {
    week.reload()
    requests.reload()
  }

  return (
    <>
      <PageHeader
        title={readOnly ? t('nav.schedule') : t('nav.planner')}
        sub={t('planner.weekOf', { date: formatDate(days[0], lang) }) + (readOnly ? ` · ${t('planner.readOnly')}` : ` · ${t('planner.noDoubleBooking')}`)}
        actions={canApprove ? <Button icon="plus" onClick={() => setCreating(true)}>{t('planner.newLesson')}</Button> : null}
      />
      <div className={cx('grid gap-5', canApprove && '2xl:grid-cols-[minmax(0,1fr)_320px]')}>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <IconButton size="sm" icon="chevronLeft" label={t('planner.prevWeek')} onClick={() => setAnchor((d) => addDays(d, -7))} />
              <Button size="sm" variant="ghost" onClick={() => setAnchor(new Date())}>{t('planner.today')}</Button>
              <IconButton size="sm" icon="chevron" label={t('planner.nextWeek')} onClick={() => setAnchor((d) => addDays(d, 7))} />
              {week.loading ? <Spinner size={18} /> : null}
            </div>
            <ul className="flex flex-wrap gap-3 text-xs" aria-label={t('planner.legend')}>
              <li className="flex items-center gap-2"><span aria-hidden="true" className={cx('h-2.5 w-3.5 rounded-sm border-s-3', EVENT_STYLES.practice)} />{t('lessons.types.practice')}</li>
              <li className="flex items-center gap-2"><span aria-hidden="true" className={cx('h-2.5 w-3.5 rounded-sm border-s-3', EVENT_STYLES.theory)} />{t('lessons.types.theory')}</li>
              <li className="flex items-center gap-2"><span aria-hidden="true" className={cx('h-2.5 w-3.5 rounded-sm border-s-3', EVENT_STYLES.requested)} />{t('planner.request')}</li>
            </ul>
          </div>
          {week.error ? <ErrorState error={week.error} onRetry={week.reload} /> : null}
          <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full min-w-190 table-fixed border-collapse text-xs">
              <caption className="sr-only">{t('planner.gridCaption', { date: formatDate(days[0], lang) })}</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-16 border-e border-b border-border bg-surface-2 p-2"><span className="sr-only">{t('planner.time')}</span></th>
                  {days.map((d) => (
                    <th key={d.toISOString()} scope="col" className={cx('border-e border-b border-border bg-surface-2 p-2 text-center font-semibold last:border-e-0', sameDay(d, today) && 'text-primary')}>
                      {formatDayLabel(d, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hours.map((h) => (
                  <tr key={h}>
                    <th scope="row" className="border-e border-b border-border p-2 text-end align-top font-normal text-muted tabular">
                      {String(h).padStart(2, '0')}:00
                    </th>
                    {days.map((d) => {
                      const list = cells[`${isoDate(d)}|${h}`] ?? []
                      return (
                        <td key={d.toISOString()} className="h-14 border-e border-b border-border p-1 align-top last:border-e-0">
                          <div className="flex flex-col gap-1">
                            {list.map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                onClick={() => setOpenLesson(l)}
                                className={cx('rounded-md border-s-3 px-1.5 py-1 text-start text-tiny leading-tight', EVENT_STYLES[l.status === 'requested' ? 'requested' : l.type] ?? EVENT_STYLES.practice)}
                              >
                                <span className="block font-semibold">
                                  {l.status === 'requested' ? `${t('planner.request')} · ` : ''}
                                  {l.type === 'theory' && !l.student ? t('lessons.types.theory') : shortName(l.student?.name)}
                                </span>
                                <span className="block opacity-90">
                                  {[l.instructor ? shortName(l.instructor.name) : null, l.vehicle?.name].filter(Boolean).join(' · ') ||
                                    (l.status === 'requested' ? t('planner.awaiting') : t(`lessons.types.${l.type}`))}
                                </span>
                                {l.status === 'completed' ? <span className="block">{t('status.completed')}</span> : null}
                              </button>
                            ))}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {canApprove ? (
          <div className="2xl:sticky 2xl:top-20 2xl:self-start">
            {requests.error ? <ErrorState error={requests.error} onRetry={requests.reload} /> : null}
            <LessonRequests requests={listOf(requests.data)} instructors={instructors.list} vehicles={vehicles.list} onChanged={reloadAll} />
          </div>
        ) : null}
      </div>
      <LessonDialog lesson={openLesson} canManage={canApprove} onClose={() => setOpenLesson(null)} onChanged={reloadAll} />
      {creating ? (
        <NewLessonDialog
          open
          onClose={() => setCreating(false)}
          onDone={reloadAll}
          instructors={instructors.list}
          vehicles={vehicles.list}
          defaultDate={isoDate(days.find((d) => d >= addDays(today, -1)) ?? days[0])}
        />
      ) : null}
    </>
  )
}

function LessonDialog({ lesson, canManage, onClose, onChanged }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const now = useNow()

  async function act(action) {
    setBusy(action)
    setError('')
    try {
      await api.post(`/lessons/${lesson.id}/${action}`)
      toast.success(t(action === 'complete' ? 'planner.completedToast' : 'planner.cancelledToast'))
      onChanged()
      onClose()
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(null)
    }
  }

  if (!lesson) return null
  const started = new Date(lesson.starts_at) <= now
  return (
    <Dialog
      open
      onClose={() => {
        setError('')
        onClose()
      }}
      title={`${t(`lessons.types.${lesson.type}`)} · ${formatDayLabel(lesson.starts_at, lang)}`}
      description={`${formatTime(lesson.starts_at, lang)}–${formatTime(lesson.ends_at, lang)}`}
      footer={
        canManage && lesson.status === 'approved' ? (
          <>
            <Button variant="danger" loading={busy === 'cancel'} onClick={() => act('cancel')}>{t('planner.cancelLesson')}</Button>
            <Button variant="success" icon="check" disabled={!started} loading={busy === 'complete'} onClick={() => act('complete')}>{t('planner.markDone')}</Button>
          </>
        ) : null
      }
    >
      {error ? <Alert tone="bad" role="alert" className="mb-3">{error}</Alert> : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="text-muted">{t('students.status')}</dt>
        <dd><StatusBadge status={lesson.status} /></dd>
        <dt className="text-muted">{t('payments.student')}</dt>
        <dd className="font-medium">{lesson.student?.name ?? '—'}</dd>
        <dt className="text-muted">{t('planner.instructor')}</dt>
        <dd>{lesson.instructor?.name ?? '—'}</dd>
        <dt className="text-muted">{t('planner.vehicle')}</dt>
        <dd>{lesson.vehicle ? `${lesson.vehicle.name} · ${lesson.vehicle.plate}` : '—'}</dd>
        {lesson.note ? (
          <>
            <dt className="text-muted">{t('lessons.note')}</dt>
            <dd>{lesson.note}</dd>
          </>
        ) : null}
      </dl>
      {canManage && lesson.status === 'approved' && !started ? <p className="mt-3 text-xs text-muted">{t('planner.doneLater')}</p> : null}
    </Dialog>
  )
}
