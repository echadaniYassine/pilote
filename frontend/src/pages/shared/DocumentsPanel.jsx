import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { listOf } from '../../lib/resource.js'
import { latestByType } from '../../lib/documents.js'
import { formatBytes, formatDate } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import Button from '../../components/Button.jsx'
import Dialog from '../../components/Dialog.jsx'
import FileUpload from '../../components/FileUpload.jsx'
import ReasonDialog from '../../components/ReasonDialog.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import { useToast } from '../../components/toastContext.js'

export default function DocumentsPanel({ studentId, canUpload, canVerify, onChanged }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const { data, error, loading, reload } = useApi(studentId ? `/students/${studentId}/documents` : null)
  const [uploadType, setUploadType] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const docs = listOf(data)
  const required = Array.isArray(data?.required) ? data.required : []
  const latest = latestByType(docs)
  const requiredTypes = new Set(required.map((r) => r.type))
  const extra = Object.values(latest).filter((d) => !requiredTypes.has(d.type))
  const rows = [
    ...required.map((r) => ({ type: r.type, label: r.label, status: latest[r.type]?.status ?? r.status ?? 'missing', doc: latest[r.type] ?? null })),
    ...extra.map((d) => ({ type: d.type, label: t(`documents.types.${d.type}`, { defaultValue: d.type }), status: d.status, doc: d })),
  ]

  async function verify(doc, status, reason) {
    setBusyId(doc.id)
    try {
      await api.post(`/documents/${doc.id}/verify`, status === 'rejected' ? { status, reason } : { status })
      toast.success(status === 'valid' ? t('documents.verified') : t('documents.rejectedToast'))
      reload()
      onChanged?.()
    } finally {
      setBusyId(null)
    }
  }

  if (loading && !data) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!rows.length) return <EmptyState icon="file" title={t('documents.none')} />

  const label = (type) => rows.find((r) => r.type === type)?.label ?? type

  return (
    <>
      <ul className="flex flex-col gap-2.5">
        {rows.map((row) => (
          <li key={row.type} className="rounded-card border border-border bg-surface p-3.5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <Icon name="file" size={22} className="mt-0.5 text-muted" />
                <div className="min-w-0">
                  <p className="font-semibold">{row.label}</p>
                  {row.doc ? (
                    <p className="text-xs text-muted">
                      <bdi>
                        <a href={row.doc.download_url} target="_blank" rel="noopener" className="font-medium text-primary underline-offset-2 hover:underline" dir="ltr">
                          {row.doc.original_name}
                        </a>
                      </bdi>{' '}
                      · <bdi>{formatBytes(row.doc.size, i18n.language)}</bdi> · <bdi>{formatDate(row.doc.created_at, i18n.language)}</bdi>
                    </p>
                  ) : (
                    <p className="text-xs text-muted">{t('documents.notUploaded')}</p>
                  )}
                </div>
              </div>
              <StatusBadge status={row.status} />
            </div>
            {row.doc?.status === 'rejected' && row.doc.rejection_reason ? (
              <Alert tone="bad" className="mt-2.5" title={t('documents.rejectionReason')}>{row.doc.rejection_reason}</Alert>
            ) : null}
            {row.doc?.status === 'valid' && row.doc.verified_by ? (
              <p className="mt-2 text-xs text-muted">{t('documents.verifiedBy', { name: row.doc.verified_by.name, date: formatDate(row.doc.verified_at, i18n.language) })}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {canUpload && row.status !== 'valid' ? (
                <Button size="sm" variant={row.doc ? 'ghost' : 'primary'} icon="upload" onClick={() => setUploadType(row.type)}>
                  {row.doc ? t('documents.uploadAgain') : t('documents.upload')}
                </Button>
              ) : null}
              {canVerify && row.doc?.status === 'pending' ? (
                <>
                  <Button size="sm" variant="success" icon="check" loading={busyId === row.doc.id} onClick={() => verify(row.doc, 'valid').catch((err) => toast.error(errorText(t, err)))}>
                    {t('documents.markValid')}
                  </Button>
                  <Button size="sm" variant="danger" icon="x" onClick={() => setRejecting(row.doc)}>
                    {t('documents.reject')}
                  </Button>
                </>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <UploadDialog
        studentId={studentId}
        type={uploadType}
        label={uploadType ? label(uploadType) : ''}
        onClose={() => setUploadType(null)}
        onDone={() => {
          setUploadType(null)
          reload()
          onChanged?.()
        }}
      />
      <ReasonDialog
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={t('documents.rejectTitle', { name: rejecting ? label(rejecting.type) : '' })}
        label={t('documents.rejectReasonLabel')}
        confirmLabel={t('documents.reject')}
        onConfirm={(reason) => verify(rejecting, 'rejected', reason)}
      />
    </>
  )
}

function UploadDialog({ studentId, type, label, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setFile(null)
    setError('')
    onClose()
  }

  async function submit(e) {
    e.preventDefault()
    if (!file) {
      setError(t('upload.required'))
      return
    }
    const fd = new FormData()
    fd.append('type', type)
    fd.append('file', file)
    setBusy(true)
    try {
      await api.post(`/students/${studentId}/documents`, fd)
      toast.success(t('documents.uploaded'))
      setFile(null)
      setError('')
      onDone()
    } catch (err) {
      setError(err.field?.('file') || err.field?.('type') || errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={!!type}
      onClose={close}
      title={t('documents.uploadTitle', { name: label })}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          <Button type="submit" form="doc-upload" icon="upload" loading={busy}>{t('common.send')}</Button>
        </>
      }
    >
      <form id="doc-upload" noValidate onSubmit={submit}>
        <FileUpload key={type} label={t('documents.file')} required onChange={(f) => { setFile(f); setError('') }} error={error} />
      </form>
    </Dialog>
  )
}
