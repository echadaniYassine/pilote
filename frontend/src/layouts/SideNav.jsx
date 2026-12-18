import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import Icon from '../components/Icon.jsx'
import cx from '../components/cx.js'

export function NavItem({ item, count, onNavigate }) {
  const { t } = useTranslation()
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-3 rounded-control px-3 py-2.5 font-medium',
          isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface-2 hover:text-text',
        )
      }
    >
      <Icon name={item.icon} />
      <span className="flex-1 truncate">{t(item.label)}</span>
      {count ? (
        <span className="ms-auto rounded-full bg-accent px-2 py-px text-tiny font-bold text-on-accent">
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">({count})</span>
        </span>
      ) : null}
    </NavLink>
  )
}

export default function SideNav({ items, adminItems = [], counts = {}, onNavigate, footer }) {
  const { t } = useTranslation()
  return (
    <div className="flex h-full flex-col px-3.5 py-5">
      <nav aria-label={t('nav.main')} className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {items.map((item) => (
          <NavItem key={item.to} item={item} count={item.badge ? counts[item.badge] : 0} onNavigate={onNavigate} />
        ))}
        {adminItems.length ? (
          <>
            <p className="px-3 pt-4 pb-1.5 text-tiny font-semibold tracking-widest text-muted uppercase">{t('nav.admin')}</p>
            {adminItems.map((item) => (
              <NavItem key={item.to} item={item} onNavigate={onNavigate} />
            ))}
          </>
        ) : null}
      </nav>
      {footer}
    </div>
  )
}
