import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import { Input } from '../../components/Field.jsx'
import Button from '../../components/Button.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import { api } from '../../lib/api.js'
import { errorText } from '../../lib/errors.js'
import { isEmail } from '../../lib/validation.js'

export default function ForgotPassword() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [serverError, setServerError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = `${t('reset.forgotTitle')} · ${t('app.name')}`
  }, [t])

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    if (!email.trim()) return setError(t('errors.required'))
    if (!isEmail(email)) return setError(t('errors.email'))
    setError('')
    setBusy(true)
    try {
      await api.post('/forgot-password', { email: email.trim() })
      setSent(true)
    } catch (err) {
      if (err.status === 422 && err.field('email')) setError(err.field('email'))
      else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-primary">
        <Icon name="arrowLeft" size={18} />
        {t('reset.backToLogin')}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{t('reset.forgotTitle')}</h1>
        <p className="mt-1 text-muted">{t('reset.forgotSub')}</p>
      </div>
      {sent ? (
        <Alert tone="ok" role="status" title={t('reset.sentTitle')}>{t('reset.sent')}</Alert>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
          <Input label={t('auth.email')} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} required />
          <Button type="submit" size="lg" block loading={busy}>{t('reset.sendLink')}</Button>
        </form>
      )}
    </AuthLayout>
  )
}
