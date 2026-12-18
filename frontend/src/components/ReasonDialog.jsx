import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Dialog from './Dialog.jsx'
import Button from './Button.jsx'
import { Textarea } from './Field.jsx'
import Alert from './Alert.jsx'
import { errorText } from '../lib/errors.js'

/** Ask for a required reason (reject a document or payment, refuse a lesson). */
export default function ReasonDialog({ open, onClose, title, description, label, confirmLabel, onConfirm, field = 'reason' }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setReason('')
    setError('')
    setServerError('')
    onClose()
  }

  async function submit(e) {
    e.preventDefault()
    if (!reason.trim()) {
      setError(t('errors.required'))
      return
    }
    setBusy(true)
    setServerError('')
    try {
      await onConfirm(reason.trim())
      close()
    } catch (err) {
      if (err?.field?.(field)) setError(err.field(field))
      else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          <Button variant="danger" type="submit" form="reason-form" loading={busy} icon="x">{confirmLabel}</Button>
        </>
      }
    >
      <form id="reason-form" noValidate onSubmit={submit} className="flex flex-col gap-3">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        <Textarea label={label} required value={reason} onChange={(e) => setReason(e.target.value)} error={error} rows={3} data-autofocus />
      </form>
    </Dialog>
  )
}
