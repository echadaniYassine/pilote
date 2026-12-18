import { useTranslation } from 'react-i18next'
import DemoBanner from '../components/DemoBanner.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import SkipLink from './SkipLink.jsx'

/** Split screen used by sign-in, password reset and the forced password change. */
export default function AuthLayout({ children }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <DemoBanner />
      <div className="flex flex-1">
        <div className="hidden flex-[1.1] flex-col justify-between bg-linear-160 from-primary to-accent p-14 text-on-primary lg:flex rtl:bg-linear-200">
          <div className="flex items-center gap-2.5 text-2xl font-bold">
            <Icon name="steer" size={32} />
            <span>{t('app.name')}</span>
          </div>
          <div>
            <p className="max-w-md text-4xl leading-tight font-bold">{t('app.tagline')}</p>
            <p className="mt-3.5 max-w-md text-base opacity-90">{t('app.intro')}</p>
          </div>
          <ul className="flex flex-wrap gap-6 text-meta opacity-90">
            <li className="flex items-center gap-2"><Icon name="shield" size={18} />{t('app.featureRoles')}</li>
            <li className="flex items-center gap-2"><Icon name="globe" size={18} />{t('app.featureLangs')}</li>
            <li className="flex items-center gap-2"><Icon name="moon" size={18} />{t('app.featureDark')}</li>
          </ul>
        </div>
        <div className="flex flex-1 flex-col px-5 py-5 sm:px-14 sm:py-7">
          <div className="flex items-center justify-between gap-2.5 lg:justify-end">
            <span className="lg:hidden"><Logo /></span>
            <div className="flex items-center gap-2.5">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
          <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-100 flex-1 flex-col justify-center gap-4.5 py-8 outline-none">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
