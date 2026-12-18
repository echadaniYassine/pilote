import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import { PasswordInput } from '../../components/Field.jsx'
import Button from '../../components/Button.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import { useToast } from '../../components/toastContext.js'
import { errorText } from '../../lib/errors.js'
import { validatePasswords } from '../../lib/validation.js'
import { api } from '../../lib/api.js'

export default function ChangePassword() {
  const { t } = useTranslation()
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const forced = !!user?.must_change_password
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = `${t(forced ? 'auth.mustChangeTitle' : 'auth.changeTitle')} · ${t('app.name')}`
  }, [t, forced])

  async function onSubmit(e) {
    e.preventDefault()
    setServerError('')
    const next = validatePasswords(form, t)
    if (!form.current_password) next.current_password = t('errors.required')
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await api.put('/me/password', form)
      setUser((u) => (u ? { ...u, must_change_password: false } : u))
      toast.success(t('auth.passwordChanged'))
      navigate('/', { replace: true })
    } catch (err) {
      if (err.status === 422) {
        setErrors({
          current_password: err.field('current_password') ?? undefined,
          password: err.field('password') ?? undefined,
          password_confirmation: err.field('password_confirmation') ?? undefined,
        })
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setSaving(false)
    }
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <AuthLayout>
      {!forced ? (
        <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-primary">
          <Icon name="arrowLeft" size={18} />
          {t('common.back')}
        </Link>
      ) : null}
      <div>
        <h1 className="text-2xl font-bold">{t(forced ? 'auth.mustChangeTitle' : 'auth.changeTitle')}</h1>
        {forced ? <p className="mt-1 text-muted">{t('auth.mustChangeSub')}</p> : null}
      </div>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        <PasswordInput label={t('auth.currentPassword')} autoComplete="current-password" value={form.current_password} onChange={set('current_password')} error={errors.current_password} required />
        <PasswordInput label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} value={form.password} onChange={set('password')} error={errors.password} required />
        <PasswordInput label={t('auth.confirmPassword')} autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} error={errors.password_confirmation} required />
        <Button type="submit" size="lg" block loading={saving}>
          {t('common.save')}
        </Button>
        {forced ? (
          <Button
            variant="subtle"
            onClick={async () => {
              await logout().catch(() => {})
              navigate('/login', { replace: true })
            }}
          >
            {t('nav.signOut')}
          </Button>
        ) : null}
      </form>
    </AuthLayout>
  )
}
