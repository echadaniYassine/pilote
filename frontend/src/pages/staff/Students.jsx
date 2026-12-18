import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useApi } from '../../lib/useApi.js'
import { useDebounced } from '../../lib/useDebounced.js'
import { useLicenceTypes } from '../../lib/hooks.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { formatMoney } from '../../lib/money.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { SearchInput, Select } from '../../components/Field.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import TempPasswordDialog from '../../components/TempPasswordDialog.jsx'
import StudentFormDialog from './StudentFormDialog.jsx'

export default function Students() {
  const { t, i18n } = useTranslation()
  const { can } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [licence, setLicence] = useState('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(null)
  const query = useDebounced(q.trim(), 300)
  const licences = useLicenceTypes()
  const { data, error, loading, reload } = useApi('/students', { q: query, status, licence, page })
  const rows = listOf(data)
  const own = !can('students.view_all')

  const columns = [
    {
      key: 'name',
      header: t('students.name'),
      cell: (s) => (
        <Link to={`/students/${s.id}`} className="font-semibold text-primary hover:underline">
          {s.name}
        </Link>
      ),
    },
    { key: 'cin', header: t('students.cin'), cell: (s) => <span className="tabular text-muted" dir="ltr">{s.cin}</span> },
    { key: 'licence', header: t('students.licence'), cell: (s) => s.licence_type?.code ?? '—' },
    { key: 'instructor', header: t('students.instructor'), cell: (s) => s.instructor?.name ?? '—' },
    { key: 'file', header: t('students.file'), cell: (s) => <StatusBadge status={s.file_complete ? 'complete' : 'incomplete'} /> },
    {
      key: 'hours',
      header: t('students.hours'),
      cell: (s) => (
        <span className="tabular whitespace-nowrap text-meta" dir="ltr">
          {s.hours ? `${s.hours.theory_done}/${s.hours.theory_required} · ${s.hours.practice_done}/${s.hours.practice_required}` : '—'}
        </span>
      ),
    },
    ...(own
      ? []
      : [{ key: 'balance', header: t('students.remaining'), className: 'tabular whitespace-nowrap', cell: (s) => (s.balance ? formatMoney(s.balance.remaining_cents, i18n.language) : '—') }]),
    { key: 'status', header: t('students.status'), cell: (s) => <StatusBadge status={s.status} /> },
  ]

  return (
    <>
      <PageHeader
        title={own ? t('nav.myStudents') : t('nav.students')}
        sub={own ? t('students.ownSub') : t('students.sub')}
        actions={can('students.create') ? <Button icon="plus" onClick={() => setCreating(true)}>{t('students.new')}</Button> : null}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr_1fr]">
        <SearchInput label={t('students.search')} placeholder={t('students.searchPlaceholder')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <Select label={t('students.status')} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">{t('common.all')}</option>
          {['active', 'completed', 'archived'].map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </Select>
        <Select label={t('students.licence')} value={licence} onChange={(e) => { setLicence(e.target.value); setPage(1) }}>
          <option value="">{t('common.all')}</option>
          {licences.list.map((l) => <option key={l.id} value={l.code}>{l.name ?? l.code}</option>)}
        </Select>
      </div>
      <DataTable
        caption={t('nav.students')}
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        onRetry={reload}
        meta={metaOf(data)}
        onPage={setPage}
        empty={<EmptyState icon="users" title={query || status || licence ? t('students.noMatch') : t('students.none')} />}
      />
      {creating ? (
        <StudentFormDialog
          open
          onClose={() => setCreating(false)}
          onSaved={(student, password) => {
            setCreating(false)
            reload()
            if (password) setCreated({ student, password })
            else if (student?.id) navigate(`/students/${student.id}`)
          }}
        />
      ) : null}
      <TempPasswordDialog
        open={!!created}
        name={created?.student?.name}
        email={created?.student?.email}
        password={created?.password}
        onClose={() => {
          const id = created?.student?.id
          setCreated(null)
          if (id) navigate(`/students/${id}`)
        }}
      />
    </>
  )
}
