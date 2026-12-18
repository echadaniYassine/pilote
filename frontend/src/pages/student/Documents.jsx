import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useMyStudent } from '../../lib/hooks.js'
import PageHeader from '../../components/PageHeader.jsx'
import Alert from '../../components/Alert.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import DocumentsPanel from '../shared/DocumentsPanel.jsx'

export default function StudentDocuments() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const { student, error, loading, reload } = useMyStudent()
  if (loading && !student) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <PageHeader title={t('nav.documents')} sub={t('documents.studentSub')} />
      {student?.file_complete ? (
        <Alert tone="ok" className="mb-4">{t('documents.fileComplete')}</Alert>
      ) : (
        <Alert tone="info" className="mb-4">{t('documents.rules')}</Alert>
      )}
      <DocumentsPanel studentId={student?.id} canUpload={can('documents.upload')} canVerify={false} onChanged={reload} />
    </>
  )
}
