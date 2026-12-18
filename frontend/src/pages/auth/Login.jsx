import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import { Input, PasswordInput, Checkbox } from '../../components/Field.jsx'
import Button from '../../components/Button.jsx'
import Alert from '../../components/Alert.jsx'
import { errorText } from '../../lib/errors.js'
import { validateLogin } from '../../lib/validation.js'

export default function Login() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  useEffect(() => {
    document.title = `${t('auth.signIn')} · ${t('app.name')}`
  }, [t])

  async function onSubmit(e) {
    e.preventDefault()
    setServerError('')
    const errors = validateLogin(form)
    const translated = Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]))
    setFieldErrors(translated)
    if (Object.keys(errors).length) {
      ;(errors.email ? emailRef : passwordRef).current?.focus()
      return
    }
    setSubmitting(true)
    try {
      const user = await login({ email: form.email.trim(), password: form.password, remember: form.remember })
      if (user?.must_change_password) navigate('/change-password', { replace: true })
      else navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      if (err.status === 422 && err.errors) {
        const next = {}
        if (err.field('email')) next.email = err.field('email')
        if (err.field('password')) next.password = err.field('password')
        setFieldErrors(next)
        setServerError(next.email || next.password ? '' : err.message)
      } else if (err.status === 401) {
        setServerError(t('auth.failed'))
      } else {
        setServerError(errorText(t, err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  return (
    <AuthLayout>
      <div>
        <h1 className="text-3xl font-bold">{t('auth.signIn')}</h1>
        <p className="mt-1 text-muted">{t('auth.signInSub')}</p>
      </div>
      {location.state?.expired ? <Alert tone="warn">{t('auth.sessionExpired')}</Alert> : null}
      {location.state?.reset ? <Alert tone="ok" role="status">{t('reset.done')}</Alert> : null}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4.5">
        {serverError ? (
          <Alert tone="bad" role="alert">
            {serverError}
          </Alert>
        ) : null}
        <Input
          ref={emailRef}
          label={t('auth.email')}
          type="email"
          name="email"
          autoComplete="username"
          dir="ltr"
          value={form.email}
          onChange={set('email')}
          error={fieldErrors.email}
          required
        />
        <PasswordInput
          ref={passwordRef}
          label={t('auth.password')}
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={set('password')}
          error={fieldErrors.password}
          required
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox label={t('auth.remember')} checked={form.remember} onChange={set('remember')} />
          <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
            {t('auth.forgot')}
          </Link>
        </div>
        <Button type="submit" size="lg" block loading={submitting}>
          {submitting ? t('auth.signingIn') : t('auth.signIn')}
        </Button>
      </form>
      <Alert tone="info">{t('auth.firstLogin')}</Alert>
    </AuthLayout>
  )
}
