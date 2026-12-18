import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context.js'
import DemoBanner from '../components/DemoBanner.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import NotificationBell from '../components/NotificationBell.jsx'
import UserMenu, { Avatar } from '../components/UserMenu.jsx'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'
import cx from '../components/cx.js'
import SupportButton from '../pages/student/SupportButton.jsx'
import SideNav from './SideNav.jsx'
import SkipLink from './SkipLink.jsx'
import PageOutlet from './PageOutlet.jsx'
import { STUDENT_NAV } from './nav.js'

export default function StudentLayout() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const tabs = STUDENT_NAV.slice(0, 5)

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <div className="flex min-h-0 flex-1">
        <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-e border-border bg-surface md:flex">
          <div className="px-6 pt-5">
            <Logo />
          </div>
          <SideNav
            items={STUDENT_NAV}
            footer={
              <div className="mt-3 flex items-center gap-2.5 border-t border-border px-2.5 pt-3">
                <Avatar name={user?.name} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user?.name}</p>
                  <p className="truncate text-xs text-muted">{t('roles.student')}</p>
                </div>
              </div>
            }
          />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Inside the content column so the full-height sidebar keeps its user box on screen. */}
          <DemoBanner />
          <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5 md:px-8">
            <span className="md:hidden">
              <Logo compact />
            </span>
            <span className="hidden md:block" />
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle size="sm" />
              <NotificationBell size="sm" />
              <UserMenu />
            </div>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-32 outline-none md:px-8 md:pt-6 md:pb-12">
            <PageOutlet />
          </main>
        </div>
      </div>
      <SupportButton />
      <nav aria-label={t('nav.main')} className="no-print fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-surface px-1 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        {tabs.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cx('flex min-w-14 flex-col items-center gap-0.5 rounded-control px-1 py-1 text-tiny font-medium', isActive ? 'text-primary' : 'text-muted')
            }
          >
            <Icon name={item.icon} size={22} />
            <span>{t(item.label)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
