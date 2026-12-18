import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context.js'
import DemoBanner from '../components/DemoBanner.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import NotificationBell from '../components/NotificationBell.jsx'
import UserMenu, { Avatar } from '../components/UserMenu.jsx'
import Logo from '../components/Logo.jsx'
import Dialog from '../components/Dialog.jsx'
import { IconButton } from '../components/Button.jsx'
import SideNav from './SideNav.jsx'
import SkipLink from './SkipLink.jsx'
import PageOutlet from './PageOutlet.jsx'
import useNavCounts from './useNavCounts.js'
import { ADMIN_NAV, STAFF_NAV, visibleItems } from './nav.js'

export default function StaffLayout() {
  const { user, can } = useAuth()
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = visibleItems(STAFF_NAV, can)
  const adminItems = visibleItems(ADMIN_NAV, can)
  const counts = useNavCounts(can)

  const footer = (
    <div className="mt-3 flex items-center gap-2.5 border-t border-border px-2.5 pt-3">
      <Avatar name={user?.name} />
      <div className="min-w-0">
        <p className="truncate font-semibold">{user?.name}</p>
        <p className="truncate text-xs text-muted">{t(`roles.${user?.role}`)} · {t('app.schoolDemo')}</p>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <div className="flex min-h-0 flex-1">
        <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-e border-border bg-surface lg:flex">
          <div className="px-6 pt-5">
            <Logo />
          </div>
          <SideNav items={items} adminItems={adminItems} counts={counts} footer={footer} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Inside the content column so the full-height sidebar keeps its user box on screen. */}
          <DemoBanner />
          <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 lg:px-7">
            <div className="flex items-center gap-2 sm:gap-3">
              <IconButton icon="menu" label={t('nav.openMenu')} className="lg:hidden" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} />
              {/* Icon only on phones so the account menu still fits in the header. */}
              <span className="sm:hidden">
                <Logo compact />
              </span>
              <span className="hidden sm:inline lg:hidden">
                <Logo />
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
              <NotificationBell />
              <UserMenu />
            </div>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none lg:px-7">
            <PageOutlet />
          </main>
        </div>
      </div>
      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title={t('app.name')} side>
        <div className="-mx-5 -my-4">
          <SideNav items={items} adminItems={adminItems} counts={counts} onNavigate={() => setMenuOpen(false)} footer={footer} />
        </div>
      </Dialog>
    </div>
  )
}
