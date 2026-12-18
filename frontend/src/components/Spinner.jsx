import { useTranslation } from 'react-i18next'

export default function Spinner({ size = 24, label }) {
  const { t } = useTranslation()
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M21 12a9 9 0 00-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="sr-only">{label ?? t('app.loading')}</span>
    </span>
  )
}

export function LoadingBlock() {
  return (
    <div className="grid place-items-center py-12">
      <Spinner />
    </div>
  )
}
