import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate } from '../../lib/format.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import Tabs from '../../components/Tabs.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import InPersonPaymentDialog from './InPersonPaymentDialog.jsx'
import PaymentPanel from './PaymentPanel.jsx'

const STATUSES = ['pending', 'valid', 'rejected']

export default function PaymentsQueue() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { can } = useAuth()
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [recording, setRecording] = useState(false)
  const { data, error, loading, reload } = useApi('/payments', { status, page })
  const pendingCount = useApi('/payments', { status: 'pending', per_page: 1 })
  const rows = listOf(data)
  const selected = rows.find((p) => p.id === selectedId) ?? null
  const pendingTotal = metaOf(pendingCount.data)?.total

  const columns = [
    {
      key: 'student',
      header: t('payments.student'),
      cell: (p) => (
        <>
          <button type="button" onClick={() => setSelectedId(p.id)} aria-pressed={p.id === selectedId} className="text-start font-semibold text-primary hover:underline">
            {p.student.name}
          </button>
          <span className="block text-xs text-muted tabular" dir="ltr">
            <span className="sr-only">{t('students.cin')} </span>
            {p.student.cin}
          </span>
        </>
      ),
    },
    { key: 'amount', header: t('payments.amountLabel'), className: 'tabular whitespace-nowrap font-semibold', cell: (p) => formatMoney(p.amount_cents, lang) },
    {
      key: 'method',
      header: t('payments.method'),
      className: 'whitespace-nowrap',
      cell: (p) => (
        <>
          {t(`payments.methods.${p.method}`)}
          <span className="block text-xs text-muted">{t(`payments.sources.${p.source}`)}</span>
        </>
      ),
    },
    { key: 'date', header: t('payments.sentOn'), cell: (p) => <span className="tabular text-muted">{formatDate(p.created_at, lang)}</span> },
    {
      key: 'receipt',
      header: t('payments.receipt'),
      cell: (p) =>
        p.has_receipt ? (
          <span className="inline-flex items-center gap-1.5 text-primary">
            <Icon name="file" size={16} />
            <span className="text-meta">{t('common.yes')}</span>
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: 'status', header: t('students.status'), cell: (p) => <StatusBadge status={p.status} /> },
  ]

  function changeStatus(next) {
    setStatus(next)
    setPage(1)
    setSelectedId(null)
  }

  return (
    <>
      <PageHeader
        title={t('payments.queueTitle')}
        sub={status === 'pending' && pendingTotal !== undefined ? t('payments.queueSub', { n: pendingTotal }) : t('payments.queueSubAll')}
        actions={can('payments.record') ? <Button icon="plus" onClick={() => setRecording(true)}>{t('payments.inPerson')}</Button> : null}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Tabs
            idBase="pay"
            label={t('payments.filter')}
            value={status}
            onChange={changeStatus}
            tabs={STATUSES.map((s) => ({ id: s, label: t(`payments.tabs.${s}`), count: s === 'pending' ? pendingTotal : undefined }))}
          />
          <div role="tabpanel" id={`pay-panel-${status}`} aria-labelledby={`pay-tab-${status}`}>
            <DataTable
              caption={t('payments.queueTitle')}
              columns={columns}
              rows={rows}
              loading={loading}
              error={error}
              onRetry={reload}
              meta={metaOf(data)}
              onPage={setPage}
              selectedKey={selectedId}
              empty={<EmptyState icon="wallet" title={t(`payments.empty.${status}`)} />}
            />
          </div>
        </div>
        <div className="xl:sticky xl:top-20 xl:self-start">
          <PaymentPanel
            key={selected?.id ?? 'none'}
            payment={selected}
            canVerify={can('payments.verify')}
            onVerified={(p) => {
              const index = rows.findIndex((r) => r.id === p.id)
              const next = rows[index + 1] ?? rows[index - 1] ?? null
              setSelectedId(next ? next.id : null)
              reload()
              pendingCount.reload()
            }}
          />
        </div>
      </div>
      <InPersonPaymentDialog
        open={recording}
        onClose={() => setRecording(false)}
        onDone={() => {
          reload()
          pendingCount.reload()
        }}
      />
    </>
  )
}
