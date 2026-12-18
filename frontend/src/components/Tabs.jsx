import { useRef } from 'react'
import cx from './cx.js'

const tabId = (base, id) => `${base}-tab-${id}`
const panelId = (base, id) => `${base}-panel-${id}`

/** Segmented tabs (ARIA tabs pattern, arrow keys move between tabs). */
export default function Tabs({ tabs, value, onChange, label, idBase = 'tabs', className }) {
  const listRef = useRef(null)
  function onKeyDown(e) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(e.key)) return
    e.preventDefault()
    const rtl = document.documentElement.dir === 'rtl'
    const i = tabs.findIndex((t) => t.id === value)
    let next = i
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    else {
      const forward = (e.key === 'ArrowRight') !== rtl
      next = (i + (forward ? 1 : -1) + tabs.length) % tabs.length
    }
    onChange(tabs[next].id)
    listRef.current?.querySelectorAll('[role="tab"]')[next]?.focus()
  }
  return (
    <div ref={listRef} role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cx('inline-flex max-w-full overflow-x-auto rounded-control border border-border bg-surface-2 p-0.5', className)}>
      {tabs.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            id={tabId(idBase, tab.id)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId(idBase, tab.id)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cx('rounded-md px-3 py-1.5 text-meta font-semibold whitespace-nowrap', active ? 'bg-surface text-primary shadow-card' : 'text-muted hover:text-text')}
          >
            {tab.label}
            {tab.count !== undefined && tab.count !== null ? <span className="ms-1.5 tabular">· {tab.count}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ idBase = 'tabs', id, children, className }) {
  return (
    <div role="tabpanel" id={panelId(idBase, id)} aria-labelledby={tabId(idBase, id)} tabIndex={0} className={cx('outline-none', className)}>
      {children}
    </div>
  )
}
