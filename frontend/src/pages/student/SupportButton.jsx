import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import Dialog from '../../components/Dialog.jsx'
import Icon from '../../components/Icon.jsx'
import TicketForm from '../shared/TicketForm.jsx'

/** Teal floating support button, bottom end corner, students only. */
export default function SupportButton() {
  const { t } = useTranslation()
  const { user, can } = useAuth()
  const [open, setOpen] = useState(false)
  if (user?.role !== 'student' || !can('tickets.create')) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('support.open')}
        aria-haspopup="dialog"
        className="no-print fixed end-4 bottom-24 z-30 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-fab hover:opacity-90 md:end-8 md:bottom-8"
      >
        <Icon name="chat" size={24} />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('support.newTicket')} description={t('support.newSub')}>
        <TicketForm onCreated={() => setOpen(false)} />
        <Link to="/support" onClick={() => setOpen(false)} className="mt-4 inline-flex items-center gap-1.5 text-meta font-semibold text-primary hover:underline">
          {t('support.myTickets')}
          <Icon name="chevron" size={16} />
        </Link>
      </Dialog>
    </>
  )
}
