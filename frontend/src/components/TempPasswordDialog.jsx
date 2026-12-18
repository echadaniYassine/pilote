import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Dialog from './Dialog.jsx'
import Button from './Button.jsx'
import Alert from './Alert.jsx'

/** Shows a temporary password once, right after an account is created. */
export default function TempPasswordDialog({ open, onClose, name, email, password }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('accounts.createdTitle')}
      footer={<Button onClick={onClose}>{t('accounts.noted')}</Button>}
    >
      <div className="flex flex-col gap-3">
        <p>{t('accounts.createdFor', { name })}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-control bg-surface-2 p-3">
          <dt className="text-muted">{t('auth.email')}</dt>
          <dd dir="ltr" className="font-medium break-all">{email}</dd>
          <dt className="text-muted">{t('accounts.tempPassword')}</dt>
          <dd dir="ltr" className="font-mono text-lg font-bold tracking-wider break-all">{password}</dd>
        </dl>
        <div className="flex items-center gap-3">
          <Button size="sm" variant="ghost" onClick={copy}>{t('accounts.copy')}</Button>
          <span aria-live="polite" className="text-xs text-success">{copied ? t('accounts.copied') : ''}</span>
        </div>
        <Alert tone="warn">{t('accounts.onceOnly')}</Alert>
      </div>
    </Dialog>
  )
}
