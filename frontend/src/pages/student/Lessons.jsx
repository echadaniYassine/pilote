import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useMyStudent } from '../../lib/hooks.js'
import { listOf } from '../../lib/resource.js'
import { addDays, formatDayLabel, formatTime, isoDate, localeTag, sameDay } from '../../lib/format.js'
import { weekDays } from '../../lib/lessons.js'
import { errorText } from '../../lib/errors.js'
import { useNow } from '../../lib/useNow.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button, { IconButton } from '../../components/Button.jsx'
import { Textarea } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import Spinner, { LoadingBlock } from '../../components/Spinner.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import cx from '../../components/cx.js'
import { useToast } from '../../components/toastContext.js'

function firstBookableDay() {
  const now = new Date()
  // Sunday: start with the next week.
  return now.getDay() === 0 ? addDays(now, 1) : now
}

export default function StudentLessons() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { can } = useAuth()
  const me = useMyStudent()
  const lessons = useApi('/lessons', { per_page: 100 })
  const [cancelling, setCancelling] = useState(null)
  const toast = useToast()
  const hours = me.student?.hours
  const practiceLeft = hours ? Math.max(0, hours.practice_required - hours.practice_done) : null

  const all = [...listOf(lessons.data)].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
  const now = useNow()
  const upcoming = all.filter((l) => new Date(l.ends_at) >= now && l.status !== 'cancelled')
  const past = all.filter((l) => new Date(l.ends_at) < now || l.status === 'cancelled').reverse()

  return (
    <>
      <PageHeader title={t('nav.lessons')} sub={practiceLeft !== null ? t('lessons.practiceLeft', { n: practiceLeft }) : undefined} />
      <div className="flex flex-col gap-5">
        {can('lessons.request') ? <RequestLesson onDone={lessons.reload} /> : null}

        <section aria-labelledby="upcoming-title" className="flex flex-col gap-2">
          <h2 id="upcoming-title" className="text-sm font-semibold">{t('lessons.upcoming')}</h2>
          {lessons.loading && !lessons.data ? <LoadingBlock /> : null}
          {lessons.error ? <ErrorState error={lessons.error} onRetry={lessons.reload} /> : null}
          {!lessons.loading && !lessons.error && !upcoming.length ? <EmptyState icon="calendar" title={t('lessons.noneUpcoming')} /> : null}
          <ul className="flex flex-col gap-2">
            {upcoming.map((l) => (
              <LessonItem key={l.id} lesson={l} lang={lang} onCancel={l.status === 'requested' ? () => setCancelling(l) : null} />
            ))}
          </ul>
        </section>

        {past.length ? (
          <section aria-labelledby="past-title" className="flex flex-col gap-2">
            <h2 id="past-title" className="text-sm font-semibold">{t('lessons.past')}</h2>
            <ul className="flex flex-col gap-2">
              {past.map((l) => <LessonItem key={l.id} lesson={l} lang={lang} />)}
            </ul>
          </section>
        ) : null}
      </div>
      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={t('lessons.cancelTitle')}
        confirmLabel={t('lessons.cancelRequest')}
        danger
        onConfirm={async () => {
          await api.post(`/lessons/${cancelling.id}/cancel`)
          toast.success(t('lessons.cancelled'))
          lessons.reload()
        }}
      >
        <p>{cancelling ? `${formatDayLabel(cancelling.starts_at, lang)} · ${formatTime(cancelling.starts_at, lang)}` : ''}</p>
      </ConfirmDialog>
    </>
  )
}

function LessonItem({ lesson, lang, onCancel }) {
  const { t } = useTranslation()
  return (
    <li className="rounded-control border border-border bg-surface px-3.5 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold tabular">
            {formatDayLabel(lesson.starts_at, lang)} · {formatTime(lesson.starts_at, lang)}–{formatTime(lesson.ends_at, lang)}
          </p>
          <p className="text-xs text-muted">
            {[t(`lessons.types.${lesson.type}`), lesson.instructor?.name, lesson.vehicle?.name].filter(Boolean).join(' · ')}
          </p>
        </div>
        <StatusBadge status={lesson.status} />
      </div>
      {lesson.status === 'refused' && lesson.refusal_reason ? <Alert tone="bad" className="mt-2" title={t('lessons.refusalReason')}>{lesson.refusal_reason}</Alert> : null}
      {onCancel ? (
        <Button size="sm" variant="ghost" className="mt-2" onClick={onCancel}>{t('lessons.cancelRequest')}</Button>
      ) : null}
    </li>
  )
}

function RequestLesson({ onDone }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const toast = useToast()
  const [anchor, setAnchor] = useState(firstBookableDay)
  const [day, setDay] = useState(() => firstBookableDay())
  const [slot, setSlot] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const days = useMemo(() => weekDays(anchor), [anchor])
  const today = useNow()
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const slots = useApi('/lessons/free-slots', { date: isoDate(day) })
  const list = listOf(slots.data).filter((s) => new Date(s.starts_at) > today)
  const monthLabel = new Intl.DateTimeFormat(localeTag(lang), { month: 'long', year: 'numeric' }).format(days[0])
  const [firstWeek] = useState(() => weekDays(firstBookableDay())[0])
  const thisWeek = sameDay(firstWeek, days[0])

  function pickDay(d) {
    setDay(d)
    setSlot(null)
    setError('')
  }
  function moveWeek(delta) {
    const next = addDays(anchor, delta * 7)
    setAnchor(next)
    const first = weekDays(next).find((d) => d >= todayStart) ?? weekDays(next)[0]
    pickDay(first)
  }

  async function send(e) {
    e.preventDefault()
    if (!slot) {
      setError(t('lessons.pickSlot'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await api.post('/lessons/requests', { starts_at: slot.starts_at, note: note.trim() || null })
      toast.success(t('lessons.requested'))
      setSlot(null)
      setNote('')
      slots.reload()
      onDone?.()
    } catch (err) {
      if (err.status === 409) setError(t('lessons.slotTaken'))
      else setError(err.field?.('starts_at') || err.field?.('note') || errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardTitle>{t('lessons.requestTitle')}</CardTitle>
      <div className="mt-3 flex items-center justify-between">
        <b className="capitalize">{monthLabel}</b>
        <div className="flex gap-2">
          <IconButton size="sm" icon="chevronLeft" label={t('planner.prevWeek')} disabled={thisWeek} onClick={() => moveWeek(-1)} />
          <IconButton size="sm" icon="chevron" label={t('planner.nextWeek')} onClick={() => moveWeek(1)} />
        </div>
      </div>
      <div role="group" aria-label={t('lessons.day')} className="mt-3 grid grid-cols-6 gap-1.5 sm:gap-2">
        {days.map((d) => {
          const disabled = d < todayStart
          const active = sameDay(d, day)
          return (
            <button
              key={d.toISOString()}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => pickDay(d)}
              className={cx(
                'flex flex-col items-center rounded-control border px-1 py-2 font-semibold disabled:opacity-40',
                active ? 'border-2 border-primary bg-primary-soft text-primary' : 'border-border bg-surface',
              )}
            >
              <span className="text-tiny font-normal text-muted">{new Intl.DateTimeFormat(localeTag(lang), { weekday: 'short' }).format(d)}</span>
              <span className="tabular">{d.getDate()}</span>
            </button>
          )
        })}
      </div>

      <form onSubmit={send} noValidate className="mt-4 flex flex-col gap-3">
        <fieldset>
          <legend className="text-meta font-semibold">{t('lessons.freeSlots', { day: formatDayLabel(day, lang) })}</legend>
          {slots.loading ? <div className="py-3"><Spinner /></div> : null}
          {slots.error ? <ErrorState error={slots.error} onRetry={slots.reload} /> : null}
          {!slots.loading && !slots.error && !list.length ? <p className="py-2 text-meta text-muted">{t('lessons.noSlots')}</p> : null}
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {list.map((s) => {
              const active = slot?.starts_at === s.starts_at
              return (
                <button
                  key={s.starts_at}
                  type="button"
                  disabled={!s.available}
                  aria-pressed={active}
                  onClick={() => {
                    setSlot(s)
                    setError('')
                  }}
                  className={cx(
                    'rounded-control border p-2.5 text-center font-semibold tabular',
                    active ? 'border-2 border-primary bg-primary-soft text-primary' : 'border-border bg-surface',
                    !s.available && 'line-through opacity-50',
                  )}
                >
                  {formatTime(s.starts_at, lang)}
                  <small className="block text-tiny font-normal text-muted no-underline">{s.available ? t('lessons.oneHour') : t('lessons.booked')}</small>
                </button>
              )
            })}
          </div>
        </fieldset>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-control bg-surface-2 p-3 text-meta">
          <dt className="text-muted">{t('lessons.slot')}</dt>
          <dd className="text-end font-semibold tabular">{slot ? `${formatDayLabel(slot.starts_at, lang)} · ${formatTime(slot.starts_at, lang)}–${formatTime(slot.ends_at, lang)}` : '—'}</dd>
          <dt className="text-muted">{t('planner.instructor')}</dt>
          <dd className="text-end font-semibold">{t('lessons.anyInstructor')}</dd>
          <dt className="text-muted">{t('planner.vehicle')}</dt>
          <dd className="text-end font-semibold">{t('lessons.vehicleBySchool')}</dd>
        </dl>
        <Textarea label={t('lessons.note')} optional rows={2} placeholder={t('lessons.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        {error ? <Alert tone="bad" role="alert">{error}</Alert> : null}
        <Button type="submit" block loading={busy}>{t('lessons.sendRequest')}</Button>
        <p className="text-xs text-muted">{t('lessons.approvalNote')}</p>
      </form>
    </Card>
  )
}
