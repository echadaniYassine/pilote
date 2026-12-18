import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { errorText } from '../../lib/errors.js'
import { fieldErrors } from '../../lib/validation.js'
import Button from '../../components/Button.jsx'
import { Input, Textarea } from '../../components/Field.jsx'
import Alert from '../../components/Alert.jsx'
import { useToast } from '../../components/toastContext.js'

export default function TicketForm({ onCreated, id = 'ticket-form', hideSubmit = false }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [form, setForm] = useState({ subject: '', message: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const v = {}
    if (!form.subject.trim()) v.subject = t('errors.required')
    if (!form.message.trim()) v.message = t('errors.required')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      const res = await api.post('/tickets', { subject: form.subject.trim(), message: form.message.trim() })
      toast.success(t('support.sent'))
      setForm({ subject: '', message: '' })
      onCreated?.(res)
    } catch (err) {
      if (err.status === 422) {
        setErrors(fieldErrors(err, ['subject', 'message']))
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form id={id} noValidate onSubmit={submit} className="flex flex-col gap-3.5">
      {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
      <Input label={t('support.subject')} value={form.subject} maxLength={150} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} error={errors.subject} required data-autofocus />
      <Textarea label={t('support.message')} rows={4} maxLength={2000} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} error={errors.message} required />
      {hideSubmit ? null : <Button type="submit" block loading={busy}>{t('common.send')}</Button>}
      {hideSubmit && busy ? <span className="sr-only" role="status">{t('common.saving')}</span> : null}
    </form>
  )
}
