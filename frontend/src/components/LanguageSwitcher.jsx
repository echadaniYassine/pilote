import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n/index.js'
import cx from './cx.js'

export default function LanguageSwitcher({ className }) {
  const { t, i18n } = useTranslation()
  return (
    <div role="group" aria-label={t('lang.label')} className={cx('inline-flex rounded-control border border-border bg-surface-2 p-0.5', className)}>
      {LANGUAGES.map((l) => {
        const active = i18n.language === l.code
        return (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={active}
            aria-label={t(`lang.${l.code}`)}
            onClick={() => i18n.changeLanguage(l.code)}
            className={cx(
              'min-w-9 rounded-md px-2.5 py-1 text-xs font-semibold',
              active ? 'bg-surface text-primary shadow-card' : 'text-muted hover:text-text',
            )}
          >
            {l.short}
          </button>
        )
      })}
    </div>
  )
}
