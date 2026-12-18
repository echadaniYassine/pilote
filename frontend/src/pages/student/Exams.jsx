import { useTranslation } from 'react-i18next'
import { useMyStudent } from '../../lib/hooks.js'
import PageHeader from '../../components/PageHeader.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import ExamsPanel from '../shared/ExamsPanel.jsx'

export default function StudentExams() {
  const { t } = useTranslation()
  const { student, error, loading, reload } = useMyStudent()
  if (loading && !student) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <PageHeader title={t('nav.exams')} sub={t('exams.studentSub')} />
      <ExamsPanel studentId={student?.id} canRecord={false} />
    </>
  )
}
