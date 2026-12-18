import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useDebounced } from '../../lib/useDebounced.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { errorText } from '../../lib/errors.js'
import { fieldErrors, isEmail } from '../../lib/validation.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import Dialog from '../../components/Dialog.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Alert from '../../components/Alert.jsx'
import Pill from '../../components/Pill.jsx'
import TempPasswordDialog from '../../components/TempPasswordDialog.jsx'
import { Input, SearchInput, Select } from '../../components/Field.jsx'
import { useToast } from '../../components/toastContext.js'

const STAFF_ROLES = ['admin', 'secretary', 'instructor']
const ROLE_TONES = { admin: 'info', secretary: 'teal', instructor: 'info', student: 'neutral' }

export default function Users() {
  const { t } = useTranslation()
  const { user: me } = useAuth()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [created, setCreated] = useState(null)
  const query = useDebounced(q.trim())
  const { data, error, loading, reload } = useApi('/users', { q: query, role, page })

  const columns = [
    { key: 'name', header: t('students.name'), cell: (u) => <span className="font-semibold">{u.name}{u.id === me?.id ? <span className="ms-2 text-xs font-normal text-muted">({t('users.you')})</span> : null}</span> },
    { key: 'email', header: t('auth.email'), cell: (u) => <span dir="ltr" className="text-muted">{u.email}</span> },
    { key: 'role', header: t('users.role'), cell: (u) => <Pill tone={ROLE_TONES[u.role] ?? 'neutral'}>{t(`roles.${u.role}`)}</Pill> },
    {
      key: 'actions',
      header: <span className="sr-only">{t('common.actions')}</span>,
      className: 'text-end',
      cell: (u) =>
        u.role === 'student' ? null : (
          <span className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" icon="pencil" onClick={() => setEditing(u)} aria-label={`${t('common.edit')} ${u.name}`}>{t('common.edit')}</Button>
            {u.id !== me?.id ? (
              <Button size="sm" variant="danger" icon="trash" onClick={() => setDeleting(u)} aria-label={`${t('common.delete')} ${u.name}`}>{t('common.delete')}</Button>
            ) : null}
          </span>
        ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.users')} sub={t('users.sub')} actions={<Button icon="plus" onClick={() => setEditing('new')}>{t('users.new')}</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr]">
        <SearchInput label={t('users.search')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <Select label={t('users.role')} value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}>
          <option value="">{t('common.all')}</option>
          {[...STAFF_ROLES, 'student'].map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
        </Select>
      </div>
      <DataTable caption={t('nav.users')} columns={columns} rows={listOf(data)} loading={loading} error={error} onRetry={reload} meta={metaOf(data)} onPage={setPage} empty={<EmptyState icon="users" title={t('users.none')} />} />
      {editing ? (
        <UserDialog
          user={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(res) => {
            setEditing(null)
            reload()
            if (res?.temporary_password) setCreated({ user: res.user, password: res.temporary_password })
          }}
        />
      ) : null}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        danger
        title={t('users.deleteTitle', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        onConfirm={async () => {
          await api.delete(`/users/${deleting.id}`)
          toast.success(t('users.deleted'))
          reload()
        }}
      >
        <p>{t('users.deleteBody')}</p>
      </ConfirmDialog>
      <TempPasswordDialog open={!!created} name={created?.user?.name} email={created?.user?.email} password={created?.password} onClose={() => setCreated(null)} />
    </>
  )
}

function UserDialog({ user, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'secretary' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setServerError('')
    const v = {}
    if (!form.name.trim()) v.name = t('errors.required')
    if (!form.email.trim()) v.email = t('errors.required')
    else if (!isEmail(form.email)) v.email = t('errors.email')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    try {
      const body = { name: form.name.trim(), email: form.email.trim(), role: form.role }
      const res = user ? await api.patch(`/users/${user.id}`, body) : await api.post('/users', body)
      toast.success(t('users.saved'))
      onSaved(res)
    } catch (err) {
      if (err.status === 422) {
        setErrors(fieldErrors(err, ['name', 'email', 'role']))
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  return (
    <Dialog
      open
      onClose={onClose}
      title={user ? t('users.editTitle') : t('users.newTitle')}
      description={user ? undefined : t('users.newSub')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="user-form" loading={busy}>{user ? t('common.save') : t('students.create')}</Button>
        </>
      }
    >
      <form id="user-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        <Input label={t('students.name')} value={form.name} onChange={set('name')} error={errors.name} required data-autofocus />
        <Input label={t('auth.email')} type="email" dir="ltr" value={form.email} onChange={set('email')} error={errors.email} required />
        <Select label={t('users.role')} value={form.role} onChange={set('role')} error={errors.role} hint={t('users.roleHint')}>
          {STAFF_ROLES.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
        </Select>
      </form>
    </Dialog>
  )
}
