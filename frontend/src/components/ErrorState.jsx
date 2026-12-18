import { useTranslation } from 'react-i18next'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import { errorText } from '../lib/errors.js'

export default function ErrorState({ error, onRetry }) {
  const { t } = useTranslation()
  return (
    <Alert
      tone="bad"
      role="alert"
      title={t('errors.title')}
      action={onRetry ? <Button size="sm" variant="ghost" onClick={onRetry}>{t('common.retry')}</Button> : null}
    >
      {errorText(t, error)}
    </Alert>
  )
}
