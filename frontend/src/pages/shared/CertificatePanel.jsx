import { useTranslation } from 'react-i18next'
import { useApi } from '../../lib/useApi.js'
import { formatDate } from '../../lib/format.js'
import Card, { CardTitle } from '../../components/Card.jsx'
import Icon from '../../components/Icon.jsx'
import Pill from '../../components/Pill.jsx'
import Alert from '../../components/Alert.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'

// The certificate itself is a French document (handoff: French PDF only), so the
// preview text below is French in every UI language on purpose.
const FR = {
  title: 'Attestation de fin de formation',
  demo: 'Document de démonstration, non officiel',
  watermark: 'DÉMO',
  director: 'Le directeur',
}

function frDate(value) {
  return value ? formatDate(value, 'fr') : '—'
}

function CheckRow({ label, ok, detail }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between gap-2">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        {detail ? <b className="tabular" dir="ltr">{detail}</b> : null}
        <Pill tone={ok ? 'ok' : 'warn'}>{ok ? t('certificate.ok') : t('certificate.notYet')}</Pill>
      </span>
    </div>
  )
}

/** Eligibility, French preview and PDF download for one student. */
export default function CertificatePanel({ student, canGenerate }) {
  const { t } = useTranslation()
  const { data, error, loading, reload } = useApi(student && canGenerate ? `/students/${student.id}/certificate` : null)
  if (!canGenerate) return <Alert tone="info">{t('certificate.noPermission')}</Alert>
  if (loading && !data) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return null

  // Single resources are not wrapped by the API; accept a wrapped one too.
  const cert = typeof data.eligible === 'boolean' ? data : data.data
  const fields = cert?.data ?? {}
  const missing = cert?.missing ?? []
  const hours = student.hours
  const pdfUrl = `/api/students/${student.id}/certificate/pdf`

  return (
    <div className="@container">
      <div className="grid gap-5 @4xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>{t('certificate.eligibility')}</CardTitle>
            <div className="mt-3 flex flex-col gap-2.5 text-meta">
              <CheckRow label={t('students.theory')} ok={!missing.includes('theory_hours')} detail={hours ? t('common.hours', { done: hours.theory_done, required: hours.theory_required }) : null} />
              <CheckRow label={t('students.practice')} ok={!missing.includes('practice_hours')} detail={hours ? t('common.hours', { done: hours.practice_done, required: hours.practice_required }) : null} />
              <CheckRow label={t('students.file')} ok={!missing.includes('file_incomplete')} />
            </div>
            <p className="mt-3 text-xs text-muted">{t('certificate.hoursSetting')}</p>
          </Card>
          {cert?.eligible ? (
            <>
              <a href={pdfUrl} target="_blank" rel="noopener" className="inline-flex h-10 items-center justify-center gap-2 rounded-control bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover">
                <Icon name="download" size={18} />
                {t('certificate.download')}
              </a>
              <p className="text-xs text-muted">{t('certificate.auditNote')}</p>
            </>
          ) : (
            <Alert tone="warn" title={t('certificate.notEligible')}>
              <ul className="list-disc ps-4">
                {missing.map((m) => <li key={m}>{t(`certificate.missing.${m}`, { defaultValue: m })}</li>)}
              </ul>
            </Alert>
          )}
        </div>

        <figure className="min-w-0 rounded-card border border-border bg-surface-2 p-4">
          <figcaption className="mb-3 text-meta text-muted">{t('certificate.previewCaption')}</figcaption>
          {/* Scrolls from the left edge in Arabic too: the certificate itself is French. */}
          <div dir="ltr" className="overflow-x-auto">
            <div lang="fr" dir="ltr" className="relative mx-auto flex aspect-[1.41] w-full min-w-150 max-w-190 flex-col overflow-hidden rounded-md bg-paper p-8 font-serif text-paper-text shadow-pop outline-2 -outline-offset-12 outline-paper-accent">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center font-sans text-7xl font-bold text-paper-mark">{FR.watermark}</span>
              <div className="flex items-start justify-between font-sans">
                <span className="flex items-center gap-2 text-lg font-bold text-paper-accent">
                  <Icon name="steer" size={28} />
                  {fields.school_name}
                </span>
                <span className="text-end text-xs text-paper-muted">{fields.school_city}</span>
              </div>
              <div className="mt-6 text-center">
                <p className="text-2xl font-bold sm:text-3xl">{FR.title}</p>
                <p className="mt-1.5 font-sans text-xs font-semibold tracking-widest text-paper-warn uppercase">{FR.demo}</p>
              </div>
              <p className="mt-5 text-center text-sm leading-relaxed">{fields.wording}</p>
              <p className="mt-3 text-center text-base leading-relaxed">
                <b>{fields.student_name}</b>, CIN <b>{fields.cin}</b> · catégorie <b>{fields.licence_code}</b>
                <br />
                du <b>{frDate(fields.training_start)}</b> au <b>{frDate(fields.training_end)}</b> · <b>{fields.theory_hours} h</b> de théorie, <b>{fields.practice_hours} h</b> de pratique.
              </p>
              <div className="mt-auto flex items-end justify-between font-sans text-sm">
                <span>Fait{fields.school_city ? ` à ${fields.school_city}` : ''}, le {frDate(fields.issued_at)}</span>
                <span className="flex items-end gap-6">
                  <span className="grid size-20 -rotate-12 place-items-center rounded-full border-2 border-paper-accent p-1 text-center text-tiny text-paper-accent">{fields.stamp_text}</span>
                  <span className="border-t border-paper-text pt-1">{FR.director}</span>
                </span>
              </div>
            </div>
          </div>
        </figure>
      </div>
    </div>
  )
}
