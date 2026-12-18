import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { listOf } from '../../lib/resource.js'
import { formatDate } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import { fieldErrors } from '../../lib/validation.js'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import Dialog from '../../components/Dialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Alert from '../../components/Alert.jsx'
import { Input, Select } from '../../components/Field.jsx'
import RadioGroup from '../../components/RadioGroup.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { useToast } from '../../components/toastContext.js'

const RESULTS = ['pending', 'passed', 'failed']

/** Exam history of one student, with the add / edit result form for staff. */
export default function ExamsPanel({ studentId, canRecord }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [editing, setEditing] = useState(null)
  const { data, error, loading, reload } = useApi(studentId ? `/students/${studentId}/exams` : null)
  const exams = [...listOf(data)].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id)

  const columns = [
    { key: 'date', header: t('exams.date'), cell: (e) => <span className="tabular">{formatDate(e.date, lang)}</span> },
    { key: 'type', header: t('exams.type'), cell: (e) => t(`exams.types.${e.type}`) },
    { key: 'attempt', header: t('exams.attempt'), cell: (e) => <span className="tabular">{e.attempt}</span> },
    { key: 'result', header: t('exams.result'), cell: (e) => <StatusBadge status={e.result} /> },
    ...(canRecord
      ? [{
          key: 'actions',
          header: <span className="sr-only">{t('common.actions')}</span>,
          className: 'text-end',
          cell: (e) => (
            <Button size="sm" variant="ghost" icon="pencil" onClick={() => setEditing(e)} aria-label={`${t('common.edit')} · ${t(`exams.types.${e.type}`)} ${formatDate(e.date, lang)}`}>
              {t('common.edit')}
            </Button>
          ),
        }]
      : []),
  ]

  return (
    <div className="@container">
      {/* Side by side only when the panel itself is wide enough: the Exams page gives it a narrow column. */}
      <div className={canRecord ? 'grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_320px]' : ''}>
        <DataTable
          caption={t('nav.exams')}
          columns={columns}
          rows={exams}
          loading={loading}
          error={error}
          onRetry={reload}
          empty={<EmptyState icon="exam" title={t('exams.none')} />}
        />
        {canRecord ? (
          <Card className="self-start">
            <CardTitle>{t('exams.addResult')}</CardTitle>
            <ExamForm key={exams.length} studentId={studentId} onSaved={reload} className="mt-3" />
          </Card>
        ) : null}
        {editing ? (
          <Dialog open onClose={() => setEditing(null)} title={t('exams.editTitle')}>
            <ExamForm
              exam={editing}
              studentId={studentId}
              onSaved={() => {
                setEditing(null)
                reload()
              }}
            />
          </Dialog>
        ) : null}
      </div>
    </div>
  )
}

export function ExamForm({ exam, studentId, onSaved, className }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [form, setForm] = useState({ type: exam?.type ?? 'theory', date: exam?.date ?? '', result: exam?.result ?? 'pending' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const v = {}
    if (!form.date) v.date = t('errors.required')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      if (exam) await api.patch(`/exams/${exam.id}`, form)
      else await api.post('/exams', { student_id: studentId, ...form })
      toast.success(t('exams.saved'))
      if (!exam) setForm({ type: form.type, date: '', result: 'pending' })
      onSaved?.()
    } catch (err) {
      if (err.status === 422) {
        setErrors(fieldErrors(err, ['type', 'date', 'result']))
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className={`flex flex-col gap-3.5 ${className ?? ''}`}>
      {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
      <RadioGroup
        legend={t('exams.type')}
        value={form.type}
        onChange={(type) => setForm((f) => ({ ...f, type }))}
        error={errors.type}
        options={[
          { value: 'theory', label: t('exams.types.theory') },
          { value: 'practical', label: t('exams.types.practical') },
        ]}
      />
      <Input label={t('exams.date')} type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} error={errors.date} required />
      <Select label={t('exams.result')} value={form.result} onChange={(e) => setForm((f) => ({ ...f, result: e.target.value }))} error={errors.result} hint={t('exams.resultHint')}>
        {RESULTS.map((r) => <option key={r} value={r}>{t(`status.${r}`)}</option>)}
      </Select>
      <Button type="submit" loading={busy}>{exam ? t('common.save') : t('exams.add')}</Button>
    </form>
  )
}
