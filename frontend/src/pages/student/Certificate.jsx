import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { useMyStudent } from '../../lib/hooks.js'
import PageHeader from '../../components/PageHeader.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import CertificatePanel from '../shared/CertificatePanel.jsx'

export default function StudentCertificate() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const { student, error, loading, reload } = useMyStudent()
  if (loading && !student) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  return (
    <>
      <PageHeader title={t('nav.certificate')} sub={t('certificate.studentSub')} />
      {student ? <CertificatePanel student={student} canGenerate={can('certificates.generate')} /> : null}
    </>
  )
}
