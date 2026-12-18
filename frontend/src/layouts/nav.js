// Navigation items. `perms`: shown when the user has at least one of them.
export const STAFF_NAV = [
  { to: '/dashboard', icon: 'home', label: 'nav.dashboard', perms: ['dashboard.view'] },
  { to: '/students', icon: 'users', label: 'nav.students', ownLabel: 'nav.myStudents', perms: ['students.view_all', 'students.view_own'], ownWhen: 'students.view_all' },
  { to: '/payments', icon: 'wallet', label: 'nav.payments', perms: ['payments.verify', 'payments.record'], badge: 'payments' },
  { to: '/planner', icon: 'calendar', label: 'nav.planner', ownLabel: 'nav.schedule', perms: ['schedule.view_all', 'schedule.view_own'], ownWhen: 'schedule.view_all', badge: 'lessons' },
  { to: '/vehicles', icon: 'car', label: 'nav.vehicles', perms: ['vehicles.manage'] },
  { to: '/exams', icon: 'exam', label: 'nav.exams', perms: ['exams.record'] },
  { to: '/certificates', icon: 'cert', label: 'nav.certificates', perms: ['certificates.generate'] },
  { to: '/support', icon: 'chat', label: 'nav.support', perms: ['tickets.answer'], badge: 'tickets' },
]

export const ADMIN_NAV = [
  { to: '/users', icon: 'users', label: 'nav.users', perms: ['users.manage'] },
  { to: '/permissions', icon: 'shield', label: 'nav.permissions', perms: ['permissions.manage'] },
  { to: '/settings', icon: 'settings', label: 'nav.settings', perms: ['settings.edit'] },
  { to: '/audit', icon: 'log', label: 'nav.audit', perms: ['audit.view'] },
]

// Student: the first five are the phone tab bar; all are in the desktop sidebar.
export const STUDENT_NAV = [
  { to: '/dashboard', icon: 'home', label: 'nav.home' },
  { to: '/lessons', icon: 'calendar', label: 'nav.lessons' },
  { to: '/payments', icon: 'wallet', label: 'nav.payments' },
  { to: '/documents', icon: 'file', label: 'nav.documents' },
  { to: '/certificate', icon: 'cert', label: 'nav.certificate' },
  { to: '/exams', icon: 'exam', label: 'nav.exams' },
  { to: '/support', icon: 'chat', label: 'nav.support' },
]

export function visibleItems(items, can) {
  return items
    .filter((item) => !item.perms || can(...item.perms))
    .map((item) => ({
      ...item,
      label: item.ownLabel && !can(item.ownWhen) ? item.ownLabel : item.label,
    }))
}

/** Where to land after sign-in. */
export function homePath(user, can) {
  if (!user) return '/login'
  if (user.role === 'student') return '/dashboard'
  if (can('dashboard.view')) return '/dashboard'
  if (can('payments.verify')) return '/payments'
  if (can('schedule.view_all', 'schedule.view_own')) return '/planner'
  if (can('students.view_all', 'students.view_own')) return '/students'
  return '/change-password'
}
