import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api.js'
import { listOf } from '../lib/resource.js'
import { formatDateTime } from '../lib/format.js'
import { errorText } from '../lib/errors.js'
import { IconButton } from './Button.jsx'
import Spinner from './Spinner.jsx'
import cx from './cx.js'
import useDismiss from './useDismiss.js'

const POLL_MS = 60000

export default function NotificationBell({ size }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const ref = useRef(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const headingId = useId()
  useDismiss({ open, onClose: () => setOpen(false), containerRef: ref, triggerRef })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/notifications', { query: { per_page: 10 } })
      setItems(listOf(res))
      setUnread(res?.meta?.unread_count ?? listOf(res).filter((n) => !n.read_at).length)
      setError(null)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let alive = true
    const tick = () => {
      if (alive && document.visibilityState !== 'hidden') load()
    }
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, POLL_MS)
    return () => {
      alive = false
      clearTimeout(first)
      clearInterval(id)
    }
  }, [load])

  function toggle() {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    load()
    setTimeout(() => panelRef.current?.focus(), 0)
  }

  async function markRead(n) {
    if (!n.read_at) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)))
      setUnread((u) => Math.max(0, u - 1))
      api.post(`/notifications/${n.id}/read`).catch(() => {})
    }
    const link = n.data?.link
    if (link) {
      setOpen(false)
      if (/^https?:/i.test(link)) window.location.assign(link)
      else navigate(link)
    }
  }

  async function markAll() {
    setItems((list) => list.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })))
    setUnread(0)
    try {
      await api.post('/notifications/read-all')
    } catch {
      load()
    }
  }

  const label = unread ? t('notifications.labelUnread', { n: unread }) : t('common.notifications')
  return (
    <div ref={ref} className="relative">
      <IconButton ref={triggerRef} size={size} icon="bell" label={label} aria-expanded={open} aria-haspopup="dialog" onClick={toggle}>
        {unread ? (
          <span aria-hidden="true" className="absolute -top-1.5 -end-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-surface bg-danger px-1 text-tiny font-bold text-on-primary">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </IconButton>
      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-labelledby={headingId}
          tabIndex={-1}
          className="absolute end-0 z-40 mt-2 flex max-h-[70dvh] w-88 max-sm:fixed max-sm:inset-x-4 max-sm:top-16 max-sm:w-auto flex-col overflow-hidden rounded-card border border-border bg-surface shadow-pop outline-none"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 id={headingId} className="font-semibold">{t('common.notifications')}</h2>
            {unread ? (
              <button type="button" onClick={markAll} className="text-meta font-semibold text-primary hover:underline">
                {t('notifications.markAll')}
              </button>
            ) : null}
          </div>
          <div className="overflow-y-auto">
            {loading && !items.length ? <div className="grid place-items-center py-6"><Spinner /></div> : null}
            {error && !items.length ? <p className="px-4 py-4 text-meta text-danger">{errorText(t, error)}</p> : null}
            {!loading && !error && !items.length ? <p className="px-4 py-6 text-center text-meta text-muted">{t('notifications.none')}</p> : null}
            <ul>
              {items.map((n) => (
                <li key={n.id} className="border-b border-border last:border-b-0">
                  <button type="button" onClick={() => markRead(n)} className={cx('flex w-full gap-3 px-4 py-3 text-start hover:bg-surface-2', !n.read_at && 'bg-primary-soft/40')}>
                    <span aria-hidden="true" className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read_at ? 'bg-transparent' : 'bg-primary')} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{n.data?.title ?? t(`notifications.types.${n.type}`, { defaultValue: n.type })}</span>
                      {n.data?.body ? <span className="block text-meta text-muted">{n.data.body}</span> : null}
                      <span className="mt-0.5 block text-xs text-muted tabular">
                        {formatDateTime(n.created_at, i18n.language)}
                        {!n.read_at ? <span className="sr-only"> · {t('notifications.unread')}</span> : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}
