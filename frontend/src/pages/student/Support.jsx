import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatDate } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import Pagination from '../../components/Pagination.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { useToast } from '../../components/toastContext.js'
import TicketForm from '../shared/TicketForm.jsx'
import TicketThread from '../shared/TicketThread.jsx'

export default function StudentSupport() {
  const { t, i18n } = useTranslation()
  const { can } = useAuth()
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [expanded, setExpanded] = useState({})
  const { data, error, loading, reload } = useApi('/tickets', { page })
  const tickets = listOf(data)

  async function close(ticket) {
    try {
      await api.post(`/tickets/${ticket.id}/close`)
      toast.success(t('support.closed'))
      reload()
    } catch (err) {
      toast.error(errorText(t, err))
    }
  }

  return (
    <>
      <PageHeader title={t('nav.support')} sub={t('support.studentSub')} />
      <div className="flex flex-col gap-5">
        {can('tickets.create') ? (
          <Card>
            <CardTitle>{t('support.newTicket')}</CardTitle>
            <div className="mt-3">
              <TicketForm id="support-page-form" onCreated={reload} />
            </div>
          </Card>
        ) : null}
        <section aria-labelledby="my-tickets" className="flex flex-col gap-2">
          <h2 id="my-tickets" className="text-sm font-semibold">{t('support.myTickets')}</h2>
          {loading && !data ? <LoadingBlock /> : null}
          {error ? <ErrorState error={error} onRetry={reload} /> : null}
          {!loading && !error && !tickets.length ? <EmptyState icon="chat" title={t('support.none')} /> : null}
          <ul className="flex flex-col gap-2">
            {tickets.map((ticket) => {
              const open = expanded[ticket.id] ?? ticket.status === 'answered'
              return (
                <li key={ticket.id} className="rounded-card border border-border bg-surface p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold">
                        <button type="button" aria-expanded={open} onClick={() => setExpanded((x) => ({ ...x, [ticket.id]: !open }))} className="text-start hover:underline">
                          {ticket.subject}
                        </button>
                      </h3>
                      <p className="text-xs text-muted tabular">{formatDate(ticket.created_at, i18n.language)}</p>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </div>
                  {open ? (
                    <div className="mt-3 flex flex-col gap-3">
                      <TicketThread ticket={ticket} />
                      {ticket.status !== 'closed' ? (
                        <div>
                          <Button size="sm" variant="ghost" onClick={() => close(ticket)}>{t('support.close')}</Button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
          <Pagination meta={metaOf(data)} onPage={setPage} />
        </section>
      </div>
    </>
  )
}
