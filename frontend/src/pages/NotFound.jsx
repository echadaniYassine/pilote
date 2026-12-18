import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import EmptyState from '../components/EmptyState.jsx'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <EmptyState icon="help" title={t('errors.notFound')}>
      <Link to="/" className="font-semibold text-primary underline">{t('errors.goHome')}</Link>
    </EmptyState>
  )
}
