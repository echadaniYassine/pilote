import { useTranslation } from 'react-i18next'
import Icon from './Icon.jsx'

export default function EmptyState({ icon = 'file', title, children, action }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted">
      <span className="grid size-12 place-items-center rounded-full bg-surface-2">
        <Icon name={icon} size={24} />
      </span>
      <p className="font-semibold text-text">{title ?? t('common.emptyTitle')}</p>
      {children ? <div className="max-w-sm text-meta">{children}</div> : null}
      {action}
    </div>
  )
}
