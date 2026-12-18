import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { useDebounced } from '../../lib/useDebounced.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { isEligible } from '../../lib/certificate.js'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Pill from '../../components/Pill.jsx'
import { SearchInput } from '../../components/Field.jsx'

export default function Certificates() {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const query = useDebounced(q.trim())
  const { data, error, loading, reload } = useApi('/students', { q: query, page })
  const columns = [
    { key: 'name', header: t('students.name'), cell: (s) => <Link to={`/students/${s.id}?tab=certificate`} className="font-semibold text-primary hover:underline">{s.name}</Link> },
    { key: 'cin', header: t('students.cin'), cell: (s) => <span className="tabular text-muted" dir="ltr">{s.cin}</span> },
    { key: 'licence', header: t('students.licence'), cell: (s) => s.licence_type?.code ?? '—' },
    { key: 'hours', header: t('students.hours'), cell: (s) => <span className="tabular" dir="ltr">{s.hours ? `${s.hours.theory_done}/${s.hours.theory_required} · ${s.hours.practice_done}/${s.hours.practice_required}` : '—'}</span> },
    { key: 'eligible', header: t('certificate.eligibility'), cell: (s) => (isEligible(s) ? <Pill tone="ok">{t('certificate.eligible')}</Pill> : <Pill tone="warn">{t('certificate.notYet')}</Pill>) },
  ]
  return (
    <>
      <PageHeader title={t('nav.certificates')} sub={t('certificate.staffSub')} />
      <SearchInput className="mb-4 max-w-md" label={t('students.search')} placeholder={t('students.searchPlaceholder')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
      <DataTable caption={t('nav.certificates')} columns={columns} rows={listOf(data)} loading={loading} error={error} onRetry={reload} meta={metaOf(data)} onPage={setPage} empty={<EmptyState icon="cert" title={t('students.noMatch')} />} />
    </>
  )
}
