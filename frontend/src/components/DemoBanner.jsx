import { useTranslation } from 'react-i18next'
import Icon from './Icon.jsx'

export default function DemoBanner() {
  const { t } = useTranslation()
  return (
    <div role="note" className="no-print flex shrink-0 items-center justify-center gap-2 bg-demo px-3 py-1.5 text-center text-xs font-medium text-demo-text">
      <Icon name="info" size={16} />
      <span>{t('app.demo')}</span>
    </div>
  )
}
