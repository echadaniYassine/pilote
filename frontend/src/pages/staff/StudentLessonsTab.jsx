import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatDayLabel, formatTime } from '../../lib/format.js'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { HoursCard } from '../shared/StudentSummary.jsx'

export default function StudentLessonsTab({ student }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useApi('/lessons', { student_id: student.id, page })
  const columns = [
    { key: 'when', header: t('lessons.slot'), cell: (l) => <span className="tabular whitespace-nowrap">{formatDayLabel(l.starts_at, lang)} · {formatTime(l.starts_at, lang)}–{formatTime(l.ends_at, lang)}</span> },
    { key: 'type', header: t('planner.type'), cell: (l) => t(`lessons.types.${l.type}`) },
    { key: 'instructor', header: t('planner.instructor'), cell: (l) => l.instructor?.name ?? '—' },
    { key: 'vehicle', header: t('planner.vehicle'), cell: (l) => l.vehicle?.name ?? '—' },
    { key: 'status', header: t('students.status'), cell: (l) => <StatusBadge status={l.status} /> },
  ]
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <DataTable
        caption={t('nav.lessons')}
        columns={columns}
        rows={listOf(data)}
        loading={loading}
        error={error}
        onRetry={reload}
        meta={metaOf(data)}
        onPage={setPage}
        empty={<EmptyState icon="calendar" title={t('lessons.noneYet')} />}
      />
      <HoursCard hours={student.hours} />
    </div>
  )
}
