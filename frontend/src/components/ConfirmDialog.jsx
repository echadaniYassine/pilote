import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Dialog from './Dialog.jsx'
import Button from './Button.jsx'
import Alert from './Alert.jsx'
import { errorText } from '../lib/errors.js'

export default function ConfirmDialog({ open, onClose, title, children, confirmLabel, onConfirm, danger = false }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function confirm() {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} data-autofocus>{t('common.cancel')}</Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={confirm}>{confirmLabel ?? t('common.confirm')}</Button>
        </>
      }
    >
      {error ? <Alert tone="bad" role="alert" className="mb-3">{error}</Alert> : null}
      {children}
    </Dialog>
  )
}
