import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useMyStudent } from '../../lib/hooks.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import { checkAmount } from '../../lib/paymentForm.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import { Input } from '../../components/Field.jsx'
import RadioGroup from '../../components/RadioGroup.jsx'
import FileUpload from '../../components/FileUpload.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import Pagination from '../../components/Pagination.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import { useToast } from '../../components/toastContext.js'

export default function StudentPayments() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { can } = useAuth()
  const me = useMyStudent()
  const [page, setPage] = useState(1)
  const history = useApi('/payments', { page })
  const student = me.student
  const balance = student?.balance

  if (me.loading && !student) return <LoadingBlock />
  if (me.error) return <ErrorState error={me.error} onRetry={me.reload} />

  const reloadAll = () => {
    me.reload()
    history.reload()
  }

  return (
    <>
      <PageHeader
        title={t('nav.payments')}
        sub={student?.licence_type ? t('payments.studentSub', { licence: student.licence_type.name, price: formatMoney(balance?.price_cents, lang) }) : undefined}
      />
      <div className="flex flex-col gap-4">
        {balance ? (
          <Card>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted">{t('payments.remaining')}</span>
              <b className="tabular text-xl">{formatMoney(balance.remaining_cents, lang)}</b>
            </div>
            <ProgressBar
              className="mt-3"
              label={t('payments.paidOf', { paid: formatMoney(balance.paid_cents, lang), price: formatMoney(balance.price_cents, lang) })}
              value={balance.paid_cents}
              max={balance.price_cents}
              valueText={`${balance.price_cents ? Math.round((balance.paid_cents / balance.price_cents) * 100) : 0}%`}
            />
            <p className="mt-2 text-xs text-muted">{t('payments.onlyValidCount')}</p>
          </Card>
        ) : null}

        {can('payments.upload_receipt') ? (
          balance && balance.remaining_cents <= 0 ? (
            <Alert tone="ok">{t('payments.fullyPaid')}</Alert>
          ) : (
            <OnlinePaymentForm remainingCents={balance?.remaining_cents} onDone={reloadAll} />
          )
        ) : null}

        <section aria-labelledby="pay-history">
          <h2 id="pay-history" className="mb-2 text-sm font-semibold">{t('payments.history')}</h2>
          {history.error ? <ErrorState error={history.error} onRetry={history.reload} /> : null}
          {history.loading && !history.data ? <LoadingBlock /> : null}
          {!history.loading && !history.error && !listOf(history.data).length ? <EmptyState icon="wallet" title={t('payments.noneYet')} /> : null}
          <ul className="flex flex-col gap-2">
            {listOf(history.data).map((p) => (
              <li key={p.id} className="rounded-control border border-border bg-surface px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <b className="tabular">{formatMoney(p.amount_cents, lang)}</b>
                    <p className="text-xs text-muted">
                      {t(`payments.methods.${p.method}`)} · {t(`payments.sources.${p.source}`)} · {formatDate(p.created_at, lang)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                {p.status === 'rejected' && p.rejection_reason ? (
                  <Alert tone="bad" className="mt-2" title={t('payments.rejectionReason')}>{p.rejection_reason}</Alert>
                ) : null}
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-meta">
                  {p.has_receipt && p.receipt_url ? (
                    <a href={p.receipt_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
                      <Icon name="file" size={16} />
                      {t('payments.viewReceipt')}
                    </a>
                  ) : null}
                  {p.status === 'valid' ? (
                    <a href={`/api/payments/${p.id}/printable`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
                      <Icon name="print" size={16} />
                      {t('payments.printable')}
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <Pagination meta={metaOf(history.data)} onPage={setPage} />
        </section>
      </div>
    </>
  )
}

export function OnlinePaymentForm({ remainingCents, onDone }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('transfer')
  const [file, setFile] = useState(null)
  const [fileKey, setFileKey] = useState(0)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const { cents, error } = checkAmount(amount, t, i18n.language, remainingCents)
    const next = {}
    if (error) next.amount = error
    if (!file) next.file = t('upload.required')
    setErrors(next)
    if (Object.keys(next).length) return
    const fd = new FormData()
    fd.append('amount_cents', String(cents))
    fd.append('method', method)
    fd.append('file', file)
    setBusy(true)
    try {
      await api.post('/payments', fd)
      toast.success(t('payments.sent'))
      setAmount('')
      setFile(null)
      setFileKey((k) => k + 1)
      onDone?.()
    } catch (err) {
      if (err.status === 422) {
        const fe = {}
        if (err.field('amount_cents')) fe.amount = err.field('amount_cents')
        if (err.field('file')) fe.file = err.field('file')
        if (err.field('method')) fe.method = err.field('method')
        setErrors(fe)
        if (!Object.keys(fe).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardTitle>{t('payments.newOnline')}</CardTitle>
      <form noValidate onSubmit={submit} className="mt-3 flex flex-col gap-3.5">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        <Input
          label={t('payments.amount')}
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
          hint={t('payments.amountHint')}
          required
          inputClassName="tabular"
        />
        <RadioGroup
          legend={t('payments.method')}
          value={method}
          onChange={setMethod}
          error={errors.method}
          options={[
            { value: 'transfer', label: t('payments.methods.transfer') },
            { value: 'cash', label: t('payments.methods.cash') },
          ]}
        />
        <FileUpload key={fileKey} label={t('payments.receipt')} required onChange={(f) => { setFile(f); setErrors((x) => ({ ...x, file: undefined })) }} error={errors.file} />
        <Button type="submit" block icon="upload" loading={busy}>
          {t('payments.sendForVerification')}
        </Button>
      </form>
    </Card>
  )
}
