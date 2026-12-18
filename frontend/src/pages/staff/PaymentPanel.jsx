import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useBlobPreview } from '../../lib/useBlobPreview.js'
import { unwrap } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate, formatDateTime } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import Button from '../../components/Button.jsx'
import { Textarea } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import Spinner from '../../components/Spinner.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { useToast } from '../../components/toastContext.js'

function ReceiptPreview({ url }) {
  const { t } = useTranslation()
  const { src, type, error, loading } = useBlobPreview(url)
  if (!url) {
    return <p className="text-meta text-muted">{t('payments.noReceipt')}</p>
  }
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-control border border-border bg-surface-2 p-3 text-muted">
      {loading ? <Spinner /> : null}
      {error ? <p className="text-meta text-danger">{errorText(t, error)}</p> : null}
      {src && type.startsWith('image/') ? <img src={src} alt={t('payments.receiptAlt')} className="max-h-80 w-auto rounded-md bg-surface shadow-card" /> : null}
      {src && !type.startsWith('image/') ? <Icon name="file" size={40} /> : null}
      <a href={src || url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
        <Icon name="eye" size={16} />
        {type === 'application/pdf' ? t('payments.openPdf') : t('payments.openReceipt')}
      </a>
    </div>
  )
}

/** Side panel of the verification queue. */
export default function PaymentPanel({ payment, canVerify, onVerified }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const studentRes = useApi(payment ? `/students/${payment.student.id}` : null)
  const student = studentRes.data ? unwrap(studentRes.data) : null

  async function verify(status) {
    setError('')
    if (status === 'rejected' && !reason.trim()) {
      setReasonError(t('payments.reasonRequired'))
      return
    }
    setReasonError('')
    setBusy(status)
    try {
      await api.post(`/payments/${payment.id}/verify`, status === 'rejected' ? { status, reason: reason.trim() } : { status })
      toast.success(status === 'valid' ? t('payments.validated') : t('payments.rejectedToast'))
      setReason('')
      onVerified?.(payment, status)
    } catch (err) {
      if (err.status === 422) {
        if (err.field('reason')) setReasonError(err.field('reason'))
        else setError(err.field('amount_cents') || err.field('status') || err.message)
      } else setError(errorText(t, err))
    } finally {
      setBusy(null)
    }
  }

  if (!payment) {
    return (
      <aside className="rounded-card border border-border bg-surface p-5 text-center text-muted shadow-card">
        <Icon name="wallet" size={28} className="mx-auto" />
        <p className="mt-2">{t('payments.selectOne')}</p>
      </aside>
    )
  }

  const pending = payment.status === 'pending'
  return (
    <aside aria-label={t('payments.details')} className="flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="flex flex-col gap-2.5 border-b border-border p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-title font-semibold">{payment.student.name}</h2>
          <StatusBadge status={payment.status} />
        </div>
        <p className="flex flex-wrap gap-x-4 text-meta text-muted">
          <span dir="ltr">CIN {payment.student.cin}</span>
          {student?.licence_type ? <span>{student.licence_type.name}</span> : null}
        </p>
        <div className="flex items-baseline justify-between">
          <span className="text-muted">{t('payments.amountLabel')}</span>
          <b className="tabular text-xl">{formatMoney(payment.amount_cents, lang)}</b>
        </div>
        <div className="flex items-baseline justify-between text-meta">
          <span className="text-muted">{pending ? t('payments.remainingBefore') : t('payments.remaining')}</span>
          <b className="tabular">{student?.balance ? formatMoney(student.balance.remaining_cents, lang) : '—'}</b>
        </div>
        <p className="text-xs text-muted">
          {t(`payments.methods.${payment.method}`)} · {t(`payments.sources.${payment.source}`)} · {formatDate(payment.created_at, lang)}
        </p>
      </div>
      <div className="flex flex-col gap-3 p-5">
        <ReceiptPreview url={payment.has_receipt ? payment.receipt_url : null} />
        {error ? <Alert tone="bad" role="alert">{error}</Alert> : null}
        {payment.status === 'rejected' && payment.rejection_reason ? (
          <Alert tone="bad" title={t('payments.rejectionReason')}>{payment.rejection_reason}</Alert>
        ) : null}
        {payment.verified_by ? (
          <p className="text-xs text-muted">{t('payments.verifiedBy', { name: payment.verified_by.name, date: formatDateTime(payment.verified_at, lang) })}</p>
        ) : null}
        {payment.status === 'valid' ? (
          <a href={`/api/payments/${payment.id}/printable`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-meta font-semibold text-primary hover:underline">
            <Icon name="print" size={16} />
            {t('payments.printable')}
          </a>
        ) : null}
        {pending && canVerify ? (
          <>
            <Textarea
              label={t('payments.rejectReasonLabel')}
              placeholder={t('payments.rejectReasonPlaceholder')}
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setReasonError('')
              }}
              error={reasonError}
            />
            <div className="flex gap-2.5">
              <Button variant="danger" icon="x" className="flex-1" loading={busy === 'rejected'} disabled={!!busy} onClick={() => verify('rejected')}>
                {t('payments.reject')}
              </Button>
              <Button variant="success" icon="check" className="flex-1" loading={busy === 'valid'} disabled={!!busy} onClick={() => verify('valid')}>
                {t('payments.validate')}
              </Button>
            </div>
            <p className="text-xs text-muted">{t('payments.auditNote')}</p>
          </>
        ) : null}
      </div>
    </aside>
  )
}
