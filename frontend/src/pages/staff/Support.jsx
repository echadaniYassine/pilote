import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatDate } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Tabs from '../../components/Tabs.jsx'
import { Textarea } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { useToast } from '../../components/toastContext.js'
import TicketThread from '../shared/TicketThread.jsx'

const STATUSES = ['open', 'answered', 'closed']

export default function StaffSupport() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const { data, error, loading, reload } = useApi('/tickets', { status, page })
  const rows = listOf(data)

  const columns = [
    {
      key: 'subject',
      header: t('support.subject'),
      cell: (tk) => (
        <button type="button" aria-pressed={tk.id === selectedId} onClick={() => setSelectedId(tk.id)} className="text-start font-semibold text-primary hover:underline">
          {tk.subject}
        </button>
      ),
    },
    { key: 'student', header: t('payments.student'), cell: (tk) => tk.student?.name },
    { key: 'date', header: t('support.date'), cell: (tk) => <span className="tabular text-muted">{formatDate(tk.created_at, i18n.language)}</span> },
    { key: 'replies', header: t('support.replies'), cell: (tk) => <span className="tabular">{tk.replies?.length ?? 0}</span> },
    { key: 'status', header: t('students.status'), cell: (tk) => <StatusBadge status={tk.status} /> },
  ]

  return (
    <>
      <PageHeader title={t('nav.support')} sub={t('support.staffSub')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Tabs idBase="tickets" label={t('payments.filter')} value={status} onChange={(s) => { setStatus(s); setPage(1); setSelectedId(null) }} tabs={STATUSES.map((s) => ({ id: s, label: t(`status.${s}`) }))} />
          <div role="tabpanel" id={`tickets-panel-${status}`} aria-labelledby={`tickets-tab-${status}`}>
            <DataTable caption={t('nav.support')} columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} meta={metaOf(data)} onPage={setPage} selectedKey={selectedId} empty={<EmptyState icon="chat" title={t('support.noneStatus')} />} />
          </div>
        </div>
        <div className="xl:sticky xl:top-20 xl:self-start">
          {selectedId ? (
            <TicketDetail key={selectedId} id={selectedId} onChanged={reload} />
          ) : (
            <Card className="text-center text-muted">
              <Icon name="chat" size={28} className="mx-auto" />
              <p className="mt-2">{t('support.selectOne')}</p>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

function TicketDetail({ id, onChanged }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { data: ticket, error, loading, reload, setData } = useApi(`/tickets/${id}`)
  const [message, setMessage] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(null)

  async function reply(e) {
    e.preventDefault()
    if (!message.trim()) {
      setFieldError(t('errors.required'))
      return
    }
    setBusy('reply')
    setServerError('')
    try {
      const res = await api.post(`/tickets/${id}/replies`, { message: message.trim() })
      setMessage('')
      setFieldError('')
      toast.success(t('support.replied'))
      if (res && res.id) setData(res)
      else reload()
      onChanged()
    } catch (err) {
      if (err.field?.('message')) setFieldError(err.field('message'))
      else setServerError(errorText(t, err))
    } finally {
      setBusy(null)
    }
  }

  async function close() {
    setBusy('close')
    try {
      const res = await api.post(`/tickets/${id}/close`)
      toast.success(t('support.closed'))
      if (res && res.id) setData(res)
      else reload()
      onChanged()
    } catch (err) {
      setServerError(errorText(t, err))
    } finally {
      setBusy(null)
    }
  }

  if (loading && !ticket) return <Card><p className="text-muted">{t('app.loading')}</p></Card>
  if (error) return <Alert tone="bad" role="alert">{errorText(t, error)}</Alert>
  if (!ticket) return null
  return (
    <Card as="aside" aria-label={t('support.ticket')} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-title font-semibold">{ticket.subject}</h2>
        <StatusBadge status={ticket.status} />
      </div>
      <TicketThread ticket={ticket} />
      {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
      {ticket.status !== 'closed' ? (
        <form noValidate onSubmit={reply} className="flex flex-col gap-2.5">
          <Textarea label={t('support.reply')} rows={3} value={message} onChange={(e) => { setMessage(e.target.value); setFieldError('') }} error={fieldError} required />
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" loading={busy === 'close'} onClick={close}>{t('support.close')}</Button>
            <Button type="submit" className="flex-1" loading={busy === 'reply'}>{t('support.sendReply')}</Button>
          </div>
        </form>
      ) : null}
    </Card>
  )
}
