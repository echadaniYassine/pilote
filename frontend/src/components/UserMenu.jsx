import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context.js'
import Icon from './Icon.jsx'
import useDismiss from './useDismiss.js'

export function Avatar({ name, className = '' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase()
  return (
    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent ${className}`}>
      {initial}
    </span>
  )
}

export default function UserMenu() {
  const { user, logout } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  useDismiss({ open, onClose: () => setOpen(false), containerRef: ref, triggerRef })

  function items() {
    return Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])
  }
  function openMenu() {
    setOpen(true)
    setTimeout(() => items()[0]?.focus(), 0)
  }
  function onMenuKey(e) {
    const list = items()
    const i = list.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      list[(i + 1) % list.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      list[(i - 1 + list.length) % list.length]?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  if (!user) return null
  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('nav.userMenu')}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            openMenu()
          }
        }}
        className="flex items-center gap-2 rounded-control p-0.5 hover:bg-surface-2"
      >
        <Avatar name={user.name} />
      </button>
      {open ? (
        <div ref={menuRef} role="menu" aria-label={t('nav.account')} onKeyDown={onMenuKey} className="absolute end-0 z-40 mt-2 w-64 rounded-card border border-border bg-surface p-1.5 shadow-pop">
          <div className="border-b border-border px-3 py-2">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{t(`roles.${user.role}`)} · {user.email}</p>
          </div>
          <Link role="menuitem" to="/change-password" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-control px-3 py-2 hover:bg-surface-2">
            <Icon name="key" size={18} />
            {t('nav.changePassword')}
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={async () => {
              setOpen(false)
              await logout().catch(() => {})
              navigate('/login', { replace: true })
            }}
            className="flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-start text-danger hover:bg-danger-soft"
          >
            <Icon name="logout" size={18} />
            {t('nav.signOut')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
