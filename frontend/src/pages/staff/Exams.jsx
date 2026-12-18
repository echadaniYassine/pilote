import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/PageHeader.jsx'
import Card from '../../components/Card.jsx'
import StudentPicker from '../../components/StudentPicker.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import ExamsPanel from '../shared/ExamsPanel.jsx'

/** Staff: pick a student, see the exam history and record a result. */
export default function Exams() {
  const { t } = useTranslation()
  const [student, setStudent] = useState(null)
  return (
    <>
      <PageHeader title={t('nav.exams')} sub={t('exams.staffSub')} />
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="self-start">
          <StudentPicker label={t('exams.findStudent')} value={student} onChange={setStudent} />
        </Card>
        <div className="min-w-0">
          {student ? (
            <>
              <h2 className="mb-3 text-lg font-semibold">
                <Link to={`/students/${student.id}?tab=exams`} className="hover:underline">{student.name}</Link>{' '}
                <span className="text-meta font-normal text-muted" dir="ltr">{student.cin}</span>
              </h2>
              <ExamsPanel key={student.id} studentId={student.id} canRecord />
            </>
          ) : (
            <EmptyState icon="exam" title={t('exams.pickFirst')} />
          )}
        </div>
      </div>
    </>
  )
}
