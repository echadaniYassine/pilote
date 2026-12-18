import { useTranslation } from 'react-i18next'

export default function SkipLink() {
  const { t } = useTranslation()
  return (
    <a href="#main" className="sr-only z-70 rounded-control bg-primary px-4 py-2 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
      {t('app.skip')}
    </a>
  )
}
