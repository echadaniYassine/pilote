import { useTranslation } from 'react-i18next'
import { formatDateTime } from '../../lib/format.js'
import cx from '../../components/cx.js'

/** Original message and replies of a support ticket. */
export default function TicketThread({ ticket }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  return (
    <ol className="flex flex-col gap-2.5">
      <li className="rounded-control border border-border bg-surface px-3 py-2.5 text-meta">
        <p className="text-xs font-semibold text-muted">
          {ticket.student?.name} · <span className="tabular">{formatDateTime(ticket.created_at, lang)}</span>
        </p>
        <p className="mt-1 whitespace-pre-line">{ticket.message}</p>
      </li>
      {(ticket.replies ?? []).map((r) => {
        const staff = r.author?.role && r.author.role !== 'student'
        return (
          <li key={r.id} className={cx('rounded-control px-3 py-2.5 text-meta', staff ? 'border-s-3 border-accent bg-surface-2' : 'border border-border bg-surface')}>
            <p className={cx('text-xs font-semibold', staff ? 'text-accent' : 'text-muted')}>
              {staff ? t('support.school') : r.author?.name} {r.author?.name && staff ? `(${r.author.name})` : ''} · <span className="tabular">{formatDateTime(r.created_at, lang)}</span>
            </p>
            <p className="mt-1 whitespace-pre-line">{r.message}</p>
          </li>
        )
      })}
    </ol>
  )
}
