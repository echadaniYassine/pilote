import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from './toastContext.js'
import { useTranslation } from 'react-i18next'
import cx from './cx.js'
import Icon from './Icon.jsx'

const TONES = {
  ok: ['bg-success-soft text-success border-success', 'check'],
  bad: ['bg-danger-soft text-danger border-danger', 'alert'],
  info: ['bg-primary-soft text-primary border-primary', 'info'],
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const seq = useRef(0)
  const { t } = useTranslation()

  const dismiss = useCallback((id) => setToasts((list) => list.filter((x) => x.id !== id)), [])
  const show = useCallback(
    (message, tone = 'info') => {
      seq.current += 1
      const id = seq.current
      setToasts((list) => [...list.slice(-3), { id, message, tone }])
      setTimeout(() => dismiss(id), tone === 'bad' ? 8000 : 5000)
      return id
    },
    [dismiss],
  )
  const api = useMemo(
    () => ({ show, success: (m) => show(m, 'ok'), error: (m) => show(m, 'bad'), info: (m) => show(m, 'info'), dismiss }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-0 top-3 z-60 flex flex-col items-center gap-2 px-3">
        {toasts.map((toast) => {
          const [classes, icon] = TONES[toast.tone]
          return (
            <div key={toast.id} role={toast.tone === 'bad' ? 'alert' : 'status'} className={cx('pointer-events-auto flex w-full max-w-md items-start gap-2.5 rounded-control border-s-4 px-4 py-3 text-sm shadow-pop', classes)}>
              <Icon name={icon} size={18} className="mt-px" />
              <p className="flex-1">{toast.message}</p>
              <button type="button" onClick={() => dismiss(toast.id)} aria-label={t('common.close')} className="rounded p-0.5 opacity-80 hover:opacity-100">
                <Icon name="x" size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
