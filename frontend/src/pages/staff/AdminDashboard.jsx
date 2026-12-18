import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { unwrap } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatNumber } from '../../lib/format.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card from '../../components/Card.jsx'
import Icon from '../../components/Icon.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'

function Kpi({ icon, label, value, note }) {
  return (
    <Card>
      <p className="flex items-center gap-2 text-meta text-muted">
        <Icon name={icon} size={18} />
        {label}
      </p>
      <p className="mt-1.5 text-3xl font-bold tabular">{value}</p>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
    </Card>
  )
}

function pct(value, lang) {
  return value === null || value === undefined ? '—' : `${formatNumber(Math.round(value), lang)} %`
}

export default function AdminDashboard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { data, error, loading, reload } = useApi('/dashboard')
  const d = data ? unwrap(data) : null

  if (loading && !d) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!d) return null
  const pending = d.pending ?? {}
  const queues = [
    { key: 'payments', icon: 'wallet', to: '/payments' },
    { key: 'documents', icon: 'file', to: '/students' },
    { key: 'lessons', icon: 'calendar', to: '/planner' },
    { key: 'tickets', icon: 'chat', to: '/support' },
  ]

  return (
    <>
      <PageHeader title={t('nav.dashboard')} sub={t('dashboard.sub')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon="users" label={t('dashboard.students')} value={formatNumber(d.students_count, lang)} note={d.active_students !== undefined ? t('dashboard.active', { n: formatNumber(d.active_students, lang) }) : null} />
        <Kpi icon="wallet" label={t('dashboard.revenue')} value={formatMoney(d.verified_revenue_cents, lang)} note={t('dashboard.revenueNote')} />
        <Kpi icon="calendar" label={t('dashboard.lessonsWeek')} value={formatNumber(d.lessons_this_week, lang)} />
        <Kpi
          icon="exam"
          label={t('dashboard.passRate')}
          value={pct(d.pass_rate?.overall, lang)}
          note={t('dashboard.passRateDetail', { theory: pct(d.pass_rate?.theory, lang), practical: pct(d.pass_rate?.practical, lang) })}
        />
      </div>
      <h2 className="mt-7 mb-3 text-title font-semibold">{t('dashboard.waiting')}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {queues.map((q) => (
          <li key={q.key}>
            <Link to={q.to} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card hover:border-primary">
              <span className="grid size-10 place-items-center rounded-full bg-primary-soft text-primary">
                <Icon name={q.icon} />
              </span>
              <span className="flex-1">
                <span className="block text-2xl font-bold tabular">{formatNumber(pending[q.key] ?? 0, lang)}</span>
                <span className="text-meta text-muted">{t(`dashboard.pending.${q.key}`)}</span>
              </span>
              <Icon name="chevron" size={18} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
