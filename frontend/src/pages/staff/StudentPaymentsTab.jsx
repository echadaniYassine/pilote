import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate } from '../../lib/format.js'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Icon from '../../components/Icon.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { BalanceCard } from '../shared/StudentSummary.jsx'
import InPersonPaymentDialog from './InPersonPaymentDialog.jsx'

export default function StudentPaymentsTab({ student, canRecord, onChanged }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [page, setPage] = useState(1)
  const [recording, setRecording] = useState(false)
  const { data, error, loading, reload } = useApi('/payments', { student_id: student.id, page })

  const columns = [
    { key: 'date', header: t('payments.sentOn'), cell: (p) => <span className="tabular">{formatDate(p.created_at, lang)}</span> },
    { key: 'amount', header: t('payments.amountLabel'), className: 'tabular font-semibold whitespace-nowrap', cell: (p) => formatMoney(p.amount_cents, lang) },
    { key: 'method', header: t('payments.method'), cell: (p) => `${t(`payments.methods.${p.method}`)} · ${t(`payments.sources.${p.source}`)}` },
    { key: 'status', header: t('students.status'), cell: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'links',
      header: t('common.actions'),
      cell: (p) => (
        <span className="flex flex-wrap gap-3 text-meta">
          {p.has_receipt ? (
            <a href={p.receipt_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              <Icon name="file" size={16} />
              {t('payments.receipt')}
            </a>
          ) : null}
          {p.status === 'valid' ? (
            <a href={`/api/payments/${p.id}/printable`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              <Icon name="print" size={16} />
              {t('payments.printableShort')}
            </a>
          ) : null}
        </span>
      ),
    },
  ]

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-3">
        {canRecord ? (
          <div>
            <Button icon="plus" onClick={() => setRecording(true)}>{t('payments.inPerson')}</Button>
          </div>
        ) : null}
        <DataTable
          caption={t('nav.payments')}
          columns={columns}
          rows={listOf(data)}
          loading={loading}
          error={error}
          onRetry={reload}
          meta={metaOf(data)}
          onPage={setPage}
          empty={<EmptyState icon="wallet" title={t('payments.noneYet')} />}
        />
      </div>
      <BalanceCard balance={student.balance} />
      <InPersonPaymentDialog
        open={recording}
        initialStudent={student}
        onClose={() => setRecording(false)}
        onDone={() => {
          reload()
          onChanged?.()
        }}
      />
    </div>
  )
}
