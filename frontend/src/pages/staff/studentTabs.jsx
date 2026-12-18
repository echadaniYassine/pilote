import StudentPaymentsTab from './StudentPaymentsTab.jsx'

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
  return tabs
}
