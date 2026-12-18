import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import EmptyState from '../components/EmptyState.jsx'

export default function Forbidden() {
  const { t } = useTranslation()
  return (
    <EmptyState icon="lock" title={t('errors.forbidden')}>
      <Link to="/" className="font-semibold text-primary underline">{t('errors.goHome')}</Link>
    </EmptyState>
  )
}
