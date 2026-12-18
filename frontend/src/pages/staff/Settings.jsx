import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useLicenceTypes, useSettings } from '../../lib/hooks.js'
import { centsToInput, formatMoney, parseMoneyToCents } from '../../lib/money.js'
import { errorText } from '../../lib/errors.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import { Checkbox, Input, Textarea } from '../../components/Field.jsx'
import FileUpload from '../../components/FileUpload.jsx'
import Alert from '../../components/Alert.jsx'
import Pill from '../../components/Pill.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import { useToast } from '../../components/toastContext.js'

function useSave(onSaved) {
  const { t } = useTranslation()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function run(fn) {
    setBusy(true)
    setError(null)
    try {
      const res = await fn()
      toast.success(t('settings.saved'))
      onSaved?.(res)
      return true
    } catch (err) {
      setError(err)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

function FormError({ error, fields = [] }) {
  const { t } = useTranslation()
  if (!error) return null
  const fieldMsgs = Object.entries(error.errors ?? {}).filter(([k]) => !fields.includes(k)).map(([, v]) => v[0])
  return (
    <Alert tone="bad" role="alert">
      {fieldMsgs.length ? fieldMsgs.join(' ') : errorText(t, error)}
    </Alert>
  )
}

export default function Settings() {
  const { t } = useTranslation()
  const { settings, error, loading, reload, setData } = useSettings()
  if (loading && !settings) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!settings) return null
  const onSaved = (res) => (res && res.school ? setData(res) : reload())
  return (
    <>
      <PageHeader title={t('nav.settings')} sub={t('settings.sub')} />
      <div className="grid gap-5 xl:grid-cols-2">
        <SchoolCard school={settings.school ?? {}} onSaved={onSaved} />
        <LicenceCard />
        <DocumentsCard docs={settings.required_documents ?? []} onSaved={onSaved} />
        <CertificateCard certificate={settings.certificate ?? {}} onSaved={onSaved} reload={reload} />
        <ChannelsCard channels={settings.channels ?? {}} />
      </div>
    </>
  )
}

function SchoolCard({ school, onSaved }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({ name: school.name ?? '', city: school.city ?? '', address: school.address ?? '', phone: school.phone ?? '' })
  const [nameError, setNameError] = useState('')
  const save = useSave(onSaved)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    if (!form.name.trim()) return setNameError(t('errors.required'))
    setNameError('')
    await save.run(() => api.put('/settings', { school: form }))
  }
  return (
    <Card as="section" aria-labelledby="set-school">
      <CardTitle id="set-school">{t('settings.school')}</CardTitle>
      <form noValidate onSubmit={submit} className="mt-3 grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2"><FormError error={save.error} /></div>
        <Input label={t('settings.schoolName')} value={form.name} onChange={set('name')} error={nameError || save.error?.field?.('school.name')} required className="sm:col-span-2" />
        <Input label={t('settings.city')} value={form.city} onChange={set('city')} />
        <Input label={t('students.phone')} type="tel" dir="ltr" value={form.phone} onChange={set('phone')} />
        <Input label={t('settings.address')} value={form.address} onChange={set('address')} className="sm:col-span-2" />
        <div className="sm:col-span-2"><Button type="submit" loading={save.busy}>{t('common.save')}</Button></div>
      </form>
    </Card>
  )
}

function LicenceCard() {
  const { t } = useTranslation()
  const licences = useLicenceTypes()
  return (
    <Card as="section" aria-labelledby="set-licences">
      <CardTitle id="set-licences">{t('settings.licences')}</CardTitle>
      <p className="mt-1 text-xs text-muted">{t('settings.licencesNote')}</p>
      {licences.error ? <ErrorState error={licences.error} onRetry={licences.reload} /> : null}
      <div className="mt-3 flex flex-col gap-4">
        {licences.list.map((l) => <LicenceRow key={`${l.id}-${l.price_cents}-${l.theory_hours}-${l.practice_hours}`} licence={l} onSaved={licences.reload} />)}
      </div>
    </Card>
  )
}

function LicenceRow({ licence, onSaved }) {
  const { t, i18n } = useTranslation()
  const [form, setForm] = useState({ theory: String(licence.theory_hours ?? ''), practice: String(licence.practice_hours ?? ''), price: centsToInput(licence.price_cents) })
  const [errors, setErrors] = useState({})
  const save = useSave(onSaved)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    const v = {}
    const theory = Number(form.theory)
    const practice = Number(form.practice)
    if (!/^\d+$/.test(form.theory.trim())) v.theory = t('settings.wholeHours')
    if (!/^\d+$/.test(form.practice.trim())) v.practice = t('settings.wholeHours')
    const cents = parseMoneyToCents(form.price)
    if (cents === null || cents <= 0) v.price = t('payments.amountInvalid')
    setErrors(v)
    if (Object.keys(v).length) return
    await save.run(() => api.put(`/licence-types/${licence.id}`, { theory_hours: theory, practice_hours: practice, price_cents: cents }))
  }
  return (
    <form noValidate onSubmit={submit} className="rounded-control border border-border p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{licence.name ?? licence.code}</h3>
        <span className="text-xs text-muted tabular">{formatMoney(licence.price_cents, i18n.language)}</span>
      </div>
      <FormError error={save.error} fields={['theory_hours', 'practice_hours', 'price_cents']} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label={t('settings.theoryHours')} inputMode="numeric" value={form.theory} onChange={set('theory')} error={errors.theory || save.error?.field?.('theory_hours')} />
        <Input label={t('settings.practiceHours')} inputMode="numeric" value={form.practice} onChange={set('practice')} error={errors.practice || save.error?.field?.('practice_hours')} />
        <Input label={t('settings.price')} inputMode="decimal" value={form.price} onChange={set('price')} error={errors.price || save.error?.field?.('price_cents')} />
      </div>
      <Button type="submit" size="sm" className="mt-3" loading={save.busy}>{t('settings.saveLicence', { code: licence.code })}</Button>
    </form>
  )
}

function slug(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40)
}

function DocumentsCard({ docs, onSaved }) {
  const { t } = useTranslation()
  const [list, setList] = useState(() => docs.map((d) => ({ type: d.type, label: d.label || t(`documents.types.${d.type}`, { defaultValue: d.type }) })))
  const [newLabel, setNewLabel] = useState('')
  const [addError, setAddError] = useState('')
  const save = useSave(onSaved)
  function add(e) {
    e.preventDefault()
    const label = newLabel.trim()
    const type = slug(label)
    if (!label || !type) return setAddError(t('errors.required'))
    if (list.some((d) => d.type === type)) return setAddError(t('settings.docExists'))
    setList((l) => [...l, { type, label }])
    setNewLabel('')
    setAddError('')
  }
  return (
    <Card as="section" aria-labelledby="set-docs">
      <CardTitle id="set-docs">{t('settings.requiredDocs')}</CardTitle>
      <p className="mt-1 text-xs text-muted">{t('settings.requiredDocsNote')}</p>
      <FormError error={save.error} />
      <ul className="mt-3 flex flex-col gap-2">
        {list.map((d, i) => (
          <li key={d.type} className="flex items-end gap-2">
            <Input
              className="flex-1"
              label={t('settings.docLabel', { type: d.type })}
              value={d.label}
              onChange={(e) => setList((l) => l.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            />
            <Button variant="danger" icon="trash" aria-label={t('settings.removeDoc', { name: d.label || d.type })} onClick={() => setList((l) => l.filter((_, j) => j !== i))} className="mb-0.5" />
          </li>
        ))}
      </ul>
      <form noValidate onSubmit={add} className="mt-3 flex items-end gap-2">
        <Input className="flex-1" label={t('settings.newDoc')} value={newLabel} onChange={(e) => setNewLabel(e.target.value)} error={addError} />
        <Button type="submit" variant="ghost" icon="plus" className="mb-0.5">{t('common.add')}</Button>
      </form>
      <Button className="mt-4" loading={save.busy} onClick={() => save.run(() => api.put('/settings', { required_documents: list }))}>{t('common.save')}</Button>
    </Card>
  )
}

function CertificateCard({ certificate, onSaved, reload }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({ school_name: certificate.school_name ?? '', wording: certificate.wording ?? '', stamp_text: certificate.stamp_text ?? '' })
  const save = useSave(onSaved)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  return (
    <Card as="section" aria-labelledby="set-cert">
      <CardTitle id="set-cert">{t('settings.certificate')}</CardTitle>
      <p className="mt-1 text-xs text-muted">{t('settings.certificateNote')}</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          save.run(() => api.put('/settings', { certificate: form }))
        }}
        className="mt-3 flex flex-col gap-3.5"
      >
        <FormError error={save.error} />
        <Input label={t('settings.certSchoolName')} lang="fr" value={form.school_name} onChange={set('school_name')} />
        <Textarea label={t('settings.wording')} lang="fr" rows={3} value={form.wording} onChange={set('wording')} hint={t('settings.frenchOnly')} />
        <Input label={t('settings.stampText')} lang="fr" value={form.stamp_text} onChange={set('stamp_text')} />
        <div><Button type="submit" loading={save.busy}>{t('common.save')}</Button></div>
      </form>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <ImageUpload kind="logo" present={certificate.has_logo} onDone={reload} />
        <ImageUpload kind="signature" present={certificate.has_signature} onDone={reload} />
      </div>
    </Card>
  )
}

function ImageUpload({ kind, present, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [file, setFile] = useState(null)
  const [key, setKey] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function upload() {
    if (!file) return setError(t('upload.required'))
    const fd = new FormData()
    fd.append('file', file)
    setBusy(true)
    setError('')
    try {
      await api.post(`/settings/certificate/${kind}`, fd)
      toast.success(t('settings.imageSaved'))
      setFile(null)
      setKey((k) => k + 1)
      onDone?.()
    } catch (err) {
      setError(err.field?.('file') || errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-meta font-semibold">{t(`settings.${kind}`)}</span>
        <Pill tone={present ? 'ok' : 'neutral'}>{present ? t('settings.uploaded') : t('settings.notUploaded')}</Pill>
      </div>
      <FileUpload key={key} imagesOnly label={t(`settings.${kind}File`)} onChange={(f) => { setFile(f); setError('') }} error={error} />
      <div><Button size="sm" variant="ghost" icon="upload" loading={busy} onClick={upload}>{t('documents.upload')}</Button></div>
    </div>
  )
}

function ChannelsCard({ channels }) {
  const { t } = useTranslation()
  return (
    <Card as="section" aria-labelledby="set-channels">
      <CardTitle id="set-channels">{t('settings.channels')}</CardTitle>
      <div className="mt-3 flex flex-col gap-2.5">
        <Checkbox label={t('settings.inApp')} checked disabled readOnly />
        <Checkbox label={t('settings.email')} checked={channels.email !== false} disabled readOnly />
        <Checkbox label={t('settings.sms')} checked={false} disabled readOnly />
        <Checkbox label={t('settings.whatsapp')} checked={false} disabled readOnly />
      </div>
      <Alert tone="info" className="mt-3">{t('settings.channelsNote')}</Alert>
    </Card>
  )
}

