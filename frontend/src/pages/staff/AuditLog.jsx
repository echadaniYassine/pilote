import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatDateTime } from '../../lib/format.js'
import { formatMoney } from '../../lib/money.js'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { Select } from '../../components/Field.jsx'

const AUDIT_ACTIONS = [
  'payment.verified', 'payment.rejected', 'payment.recorded', 'document.verified', 'document.rejected',
  'role.permissions_changed', 'user.created', 'user.role_changed', 'user.deleted', 'certificate.generated',
]

function actionLabel(t, action) {
  return t(`audit.actions.${String(action).replace(/\./g, '_')}`, { defaultValue: action })
}

function show(value, key, lang) {
  if (value === null || value === undefined) return '∅'
  if (key.endsWith('_cents') && typeof value === 'number') return formatMoney(value, lang)
  if (Array.isArray(value)) return value.join(', ') || '∅'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const empty = (v) => v === null || v === undefined

/**
 * "field: old → new" lines. A key with no old value is context (the amount of a
 * verified payment, for example) and is shown as its value only.
 */
function Changes({ oldValues, newValues }) {
  const { t, i18n } = useTranslation()
  const keys = [...new Set([...Object.keys(oldValues ?? {}), ...Object.keys(newValues ?? {})])]
    .filter((k) => !(empty(oldValues?.[k]) && empty(newValues?.[k])))
  if (!keys.length) return <span className="text-muted">—</span>
  return (
    <ul className="flex flex-col gap-0.5 text-xs">
      {keys.map((k) => (
        <li key={k} className="break-words">
          <span className="font-semibold">{k}</span>:{' '}
          {oldValues && k in oldValues ? (
            <>
              <span className="text-muted line-through" aria-label={t('audit.before')}>{show(oldValues[k], k, i18n.language)}</span>{' '}
              <span aria-hidden="true">→</span>{' '}
            </>
          ) : null}
          <span aria-label={t('audit.after')}>{show(newValues?.[k], k, i18n.language)}</span>
        </li>
      ))}
    </ul>
  )
}

export default function AuditLog() {
  const { t, i18n } = useTranslation()
  const [action, setAction] = useState('')
  const [userId, setUserId] = useState('')
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi('/audit-logs', { action, user_id: userId, page })
  const staff = useApi('/users', { per_page: 100 })
  const staffList = listOf(staff.data).filter((u) => u.role !== 'student')

  const columns = [
    { key: 'when', header: t('audit.when'), cell: (l) => <span className="tabular whitespace-nowrap">{formatDateTime(l.created_at, i18n.language)}</span> },
    { key: 'user', header: t('audit.user'), cell: (l) => l.user?.name ?? t('audit.system') },
    { key: 'action', header: t('audit.action'), cell: (l) => <span className="font-medium">{actionLabel(t, l.action)}</span> },
    { key: 'subject', header: t('audit.subject'), cell: (l) => <span className="tabular text-muted">{l.subject_type ? `${l.subject_type} #${l.subject_id}` : '—'}</span> },
    { key: 'changes', header: t('audit.changes'), className: 'max-w-md', cell: (l) => <Changes oldValues={l.old_values} newValues={l.new_values} /> },
  ]

  return (
    <>
      <PageHeader title={t('nav.audit')} sub={t('audit.sub')} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <Select label={t('audit.action')} value={action} onChange={(e) => { setAction(e.target.value); setPage(1) }}>
          <option value="">{t('common.all')}</option>
          {AUDIT_ACTIONS.map((a) => <option key={a} value={a}>{actionLabel(t, a)}</option>)}
        </Select>
        <Select label={t('audit.user')} value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1) }}>
          <option value="">{t('common.all')}</option>
          {staffList.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      </div>
      <DataTable caption={t('nav.audit')} columns={columns} rows={listOf(data)} loading={loading} error={error} onRetry={reload} meta={metaOf(data)} onPage={setPage} empty={<EmptyState icon="log" title={t('audit.none')} />} />
    </>
  )
}
