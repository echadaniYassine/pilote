import StudentPaymentsTab from './StudentPaymentsTab.jsx'
import StudentLessonsTab from './StudentLessonsTab.jsx'

// Extra tabs on the staff student page, shown by permission.
export function studentTabs({ student, can, t, reload }) {
  const tabs = []
  if (can('payments.verify', 'payments.record')) {
    tabs.push({
      id: 'payments',
      label: t('nav.payments'),
      render: () => <StudentPaymentsTab student={student} canRecord={can('payments.record')} onChanged={reload} />,
    })
  }
  if (can('schedule.view_all', 'schedule.view_own')) {
    tabs.push({ id: 'lessons', label: t('students.tabLessons'), render: () => <StudentLessonsTab student={student} /> })
  }
  return tabs
}
