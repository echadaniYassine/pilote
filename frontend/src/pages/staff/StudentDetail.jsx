import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useApi } from '../../lib/useApi.js'
import { unwrap } from '../../lib/resource.js'
import { formatDate } from '../../lib/format.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button from '../../components/Button.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Icon from '../../components/Icon.jsx'
import Tabs, { TabPanel } from '../../components/Tabs.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import DocumentsPanel from '../shared/DocumentsPanel.jsx'
import { BalanceCard, HoursCard } from '../shared/StudentSummary.jsx'
import StudentFormDialog from './StudentFormDialog.jsx'
import { studentTabs } from './studentTabs.jsx'

export default function StudentDetail() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const { data, error, loading, reload, setData } = useApi(`/students/${id}`)
  const student = data ? unwrap(data) : null

  if (loading && !student) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!student) return null

  const extra = studentTabs({ student, can, t, reload })
  const tabs = [
    { id: 'profile', label: t('students.tabProfile') },
    { id: 'documents', label: t('nav.documents') },
    ...extra.map(({ id: tabIdValue, label }) => ({ id: tabIdValue, label })),
  ]
  const tab = tabs.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'profile'
  const setTab = (next) => setParams((p) => {
    const n = new URLSearchParams(p)
    n.set('tab', next)
    return n
  }, { replace: true })

  return (
    <>
      <Link to="/students" className="mb-3 inline-flex items-center gap-1.5 text-meta font-semibold text-primary">
        <Icon name="arrowLeft" size={16} />
        {t('nav.students')}
      </Link>
      <PageHeader
        title={student.name}
        sub={[student.cin, student.licence_type?.name].filter(Boolean).join(' · ')}
        actions={can('students.create') ? <Button variant="ghost" icon="pencil" onClick={() => setEditing(true)}>{t('common.edit')}</Button> : null}
      >
        <div className="mt-2 flex flex-wrap gap-2">
          <StatusBadge status={student.status} />
          <StatusBadge status={student.file_complete ? 'complete' : 'incomplete'} />
        </div>
      </PageHeader>

      <Tabs idBase="student" label={t('students.sections')} tabs={tabs} value={tab} onChange={setTab} className="mb-4" />

      {tab === 'profile' ? (
        <TabPanel idBase="student" id="profile" className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardTitle>{t('students.details')}</CardTitle>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Info label={t('students.email')} value={<span dir="ltr">{student.email}</span>} />
              <Info label={t('students.phone')} value={student.phone ? <span dir="ltr">{student.phone}</span> : '—'} />
              <Info label={t('students.cin')} value={<span dir="ltr">{student.cin}</span>} />
              <Info label={t('students.licence')} value={student.licence_type?.name ?? '—'} />
              <Info label={t('students.instructor')} value={student.instructor?.name ?? '—'} />
              <Info label={t('students.createdAt')} value={formatDate(student.created_at, i18n.language)} />
            </dl>
          </Card>
          <div className="flex flex-col gap-4">
            <BalanceCard balance={student.balance} />
            <HoursCard hours={student.hours} />
          </div>
        </TabPanel>
      ) : null}

      {tab === 'documents' ? (
        <TabPanel idBase="student" id="documents">
          <DocumentsPanel studentId={student.id} canUpload={can('documents.upload')} canVerify={can('documents.verify')} onChanged={reload} />
        </TabPanel>
      ) : null}

      {extra.map((x) =>
        x.id === tab ? (
          <TabPanel key={x.id} idBase="student" id={x.id}>
            {x.render()}
          </TabPanel>
        ) : null,
      )}

      {editing ? (
        <StudentFormDialog
          open
          student={student}
          onClose={() => setEditing(false)}
          onSaved={(next) => {
            setEditing(false)
            if (next && next.id) setData(next)
            else reload()
          }}
        />
      ) : null}
    </>
  )
}

function Info({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}
