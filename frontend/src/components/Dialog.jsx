import { useEffect, useId, useRef } from 'react'
import useFocusTrap from './useFocusTrap.js'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import cx from './cx.js'
import Icon from './Icon.jsx'

export default function Dialog({ open, onClose, title, description, children, footer, size = 'md', initialFocus, side = false }) {
  const ref = useRef(null)
  const titleId = useId()
  const descId = useId()
  const { t } = useTranslation()
  useFocusTrap(ref, { active: open, onEscape: onClose, initialFocus })

  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return createPortal(
    <div className={cx('fixed inset-0 z-50 flex bg-backdrop', side ? 'justify-start' : 'items-end justify-center p-0 sm:items-center sm:p-4')} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cx(
          'flex max-h-dvh w-full flex-col bg-surface text-text shadow-pop',
          side ? 'h-dvh max-w-xs' : cx('max-h-[90dvh] rounded-t-sheet sm:rounded-sheet', widths[size]),
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
            {description ? <p id={descId} className="mt-0.5 text-meta text-muted">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid size-9 shrink-0 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-text">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
