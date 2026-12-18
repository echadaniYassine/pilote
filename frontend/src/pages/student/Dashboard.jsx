import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useApi } from '../../lib/useApi.js'
import { useMyStudent } from '../../lib/hooks.js'
import { listOf } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate, formatDayLabel, formatTime, isoDate } from '../../lib/format.js'
import { latestByType } from '../../lib/documents.js'
import { useNow } from '../../lib/useNow.js'
import Card, { CardTitle } from '../../components/Card.jsx'
import Icon from '../../components/Icon.jsx'
import Alert from '../../components/Alert.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import { HoursCard } from '../shared/StudentSummary.jsx'

export default function StudentDashboard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { user } = useAuth()
  const now = useNow()
  const { student, error, loading, reload } = useMyStudent()
  const id = student?.id
  const lessons = useApi(id ? '/lessons' : null, { from: isoDate(now), per_page: 50 })
  const exams = useApi(id ? `/students/${id}/exams` : null)
  const docs = useApi(id ? `/students/${id}/documents` : null)

  if (loading && !student) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!student) return null

  const firstName = (user?.name || student.name || '').split(' ')[0]
  const balance = student.balance
  const lessonList = listOf(lessons.data)
  const nextLesson = lessonList.find((l) => l.status === 'approved' && new Date(l.starts_at) >= now)
  const pendingRequests = lessonList.filter((l) => l.status === 'requested')
  const today = isoDate(now)
  const nextExam = [...listOf(exams.data)].filter((e) => e.result === 'pending' && e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0]

  const latest = latestByType(listOf(docs.data))
  const required = Array.isArray(docs.data?.required) ? docs.data.required : []
  const todo = []
  required.forEach((r) => {
    const status = latest[r.type]?.status ?? r.status ?? 'missing'
    if (status === 'rejected') todo.push({ tone: 'bad', icon: 'file', text: t('home.docRejected', { name: r.label }), to: '/documents' })
    else if (status === 'missing') todo.push({ tone: 'warn', icon: 'file', text: t('home.docMissing', { name: r.label }), to: '/documents' })
  })
  pendingRequests.forEach((l) =>
    todo.push({ tone: 'info', icon: 'clock', text: t('home.requestPending', { when: `${formatDayLabel(l.starts_at, lang)} · ${formatTime(l.starts_at, lang)}` }), to: '/lessons' }),
  )

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">{t('home.hello', { name: firstName })}</h1>
        <p className="text-meta text-muted">
          {[student.licence_type?.name, student.file_complete ? t('home.fileComplete') : t('home.fileIncomplete')].filter(Boolean).join(' · ')}
        </p>
      </div>

      {balance ? (
        <section aria-label={t('payments.remaining')} className="rounded-card bg-linear-135 from-primary to-accent p-5 text-on-primary shadow-card">
          <div className="flex items-center justify-between opacity-90">
            <span>{t('payments.remaining')}</span>
            <Icon name="wallet" />
          </div>
          <p className="my-1 text-3xl font-bold tabular">{formatMoney(balance.remaining_cents, lang)}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-meta opacity-90">{t('payments.paidOf', { paid: formatMoney(balance.paid_cents, lang), price: formatMoney(balance.price_cents, lang) })}</span>
            {balance.remaining_cents > 0 ? (
              <Link to="/payments" className="rounded-control bg-surface px-3 py-1.5 text-meta font-semibold text-primary">
                {t('home.payNow')}
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      <HoursCard hours={student.hours} />

      <div className="grid grid-cols-2 gap-3">
        <Link to="/lessons" className="rounded-card border border-border bg-surface p-3.5 shadow-card hover:border-primary">
          <span className="flex items-center gap-2 text-xs text-muted"><Icon name="calendar" size={16} />{t('home.nextLesson')}</span>
          <b className="mt-1.5 block text-meta tabular">
            {nextLesson ? `${formatDayLabel(nextLesson.starts_at, lang)} · ${formatTime(nextLesson.starts_at, lang)}–${formatTime(nextLesson.ends_at, lang)}` : t('home.noneScheduled')}
          </b>
        </Link>
        <Link to="/exams" className="rounded-card border border-border bg-surface p-3.5 shadow-card hover:border-primary">
          <span className="flex items-center gap-2 text-xs text-muted"><Icon name="exam" size={16} />{nextExam ? t('home.nextExamType', { type: t(`exams.types.${nextExam.type}`) }) : t('home.nextExam')}</span>
          <b className="mt-1.5 block text-meta tabular">{nextExam ? formatDate(nextExam.date, lang) : t('home.noneScheduled')}</b>
        </Link>
      </div>

      <Card className="p-4">
        <CardTitle>{t('home.todo')}</CardTitle>
        <ul className="mt-2.5 flex flex-col gap-2">
          {todo.length ? (
            todo.map((item) => (
              <li key={item.text}>
                <Link to={item.to} className="block rounded-control hover:opacity-90">
                  <Alert tone={item.tone} icon={item.icon}>{item.text}</Alert>
                </Link>
              </li>
            ))
          ) : (
            <li><Alert tone="ok">{t('home.allDone')}</Alert></li>
          )}
        </ul>
      </Card>
    </div>
  )
}
