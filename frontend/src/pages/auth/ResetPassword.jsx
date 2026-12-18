import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import { Input, PasswordInput } from '../../components/Field.jsx'
import Button from '../../components/Button.jsx'
import Alert from '../../components/Alert.jsx'
import { api } from '../../lib/api.js'
import { errorText } from '../../lib/errors.js'
import { isEmail, validatePasswords } from '../../lib/validation.js'

export default function ResetPassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [form, setForm] = useState({ email: params.get('email') ?? '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = `${t('reset.title')} · ${t('app.name')}`
  }, [t])

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const v = validatePasswords(form, t)
    if (!form.email.trim()) v.email = t('errors.required')
    else if (!isEmail(form.email)) v.email = t('errors.email')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      await api.post('/reset-password', { token, email: form.email.trim(), password: form.password, password_confirmation: form.password_confirmation })
      navigate('/login', { replace: true, state: { reset: true } })
    } catch (err) {
      if (err.status === 422) {
        const fe = {}
        ;['email', 'password', 'password_confirmation'].forEach((f) => {
          if (err.field(f)) fe[f] = err.field(f)
        })
        setErrors(fe)
        if (err.field('token') || !Object.keys(fe).length) setServerError(err.field('token') || err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <AuthLayout>
      <div>
        <h1 className="text-2xl font-bold">{t('reset.title')}</h1>
        <p className="mt-1 text-muted">{t('reset.sub')}</p>
      </div>
      {!token ? (
        <Alert tone="bad" role="alert" title={t('reset.invalidLink')}>
          <Link to="/forgot-password" className="font-semibold underline">{t('reset.askNew')}</Link>
        </Alert>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          {serverError ? (
            <Alert tone="bad" role="alert">
              {serverError}{' '}
              <Link to="/forgot-password" className="font-semibold underline">{t('reset.askNew')}</Link>
            </Alert>
          ) : null}
          <Input label={t('auth.email')} type="email" dir="ltr" autoComplete="username" value={form.email} onChange={set('email')} error={errors.email} required />
          <PasswordInput label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} value={form.password} onChange={set('password')} error={errors.password} required />
          <PasswordInput label={t('auth.confirmPassword')} autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} error={errors.password_confirmation} required />
          <Button type="submit" size="lg" block loading={busy}>{t('reset.submit')}</Button>
        </form>
      )}
    </AuthLayout>
  )
}
