import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { useLicenceTypes } from '../../lib/hooks.js'
import { listOf, metaOf } from '../../lib/resource.js'
import { errorText } from '../../lib/errors.js'
import { fieldErrors } from '../../lib/validation.js'
import PageHeader from '../../components/PageHeader.jsx'
import Button from '../../components/Button.jsx'
import DataTable from '../../components/DataTable.jsx'
import Dialog from '../../components/Dialog.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Alert from '../../components/Alert.jsx'
import { Input, Select } from '../../components/Field.jsx'
import { StatusBadge } from '../../components/Pill.jsx'
import { useToast } from '../../components/toastContext.js'

const STATUSES = ['active', 'maintenance', 'retired']

export default function Vehicles() {
  const { t } = useTranslation()
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // null | 'new' | vehicle
  const [deleting, setDeleting] = useState(null)
  const { data, error, loading, reload } = useApi('/vehicles', { page })

  const columns = [
    { key: 'name', header: t('vehicles.name'), cell: (v) => <span className="font-semibold">{v.name}</span> },
    { key: 'plate', header: t('vehicles.plate'), cell: (v) => <span className="tabular" dir="ltr">{v.plate}</span> },
    { key: 'licence', header: t('students.licence'), cell: (v) => v.licence_type_code ?? '—' },
    { key: 'status', header: t('students.status'), cell: (v) => <StatusBadge status={v.status} /> },
    {
      key: 'actions',
      header: <span className="sr-only">{t('common.actions')}</span>,
      className: 'text-end',
      cell: (v) => (
        <span className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" icon="pencil" onClick={() => setEditing(v)} aria-label={`${t('common.edit')} ${v.name}`}>
            {t('common.edit')}
          </Button>
          <Button size="sm" variant="danger" icon="trash" onClick={() => setDeleting(v)} aria-label={`${t('common.delete')} ${v.name}`}>
            {t('common.delete')}
          </Button>
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('nav.vehicles')} sub={t('vehicles.sub')} actions={<Button icon="plus" onClick={() => setEditing('new')}>{t('vehicles.new')}</Button>} />
      <DataTable
        caption={t('nav.vehicles')}
        columns={columns}
        rows={listOf(data)}
        loading={loading}
        error={error}
        onRetry={reload}
        meta={metaOf(data)}
        onPage={setPage}
        empty={<EmptyState icon="car" title={t('vehicles.none')} />}
      />
      {editing ? (
        <VehicleDialog
          vehicle={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      ) : null}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        danger
        title={t('vehicles.deleteTitle', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        onConfirm={async () => {
          await api.delete(`/vehicles/${deleting.id}`)
          toast.success(t('vehicles.deleted'))
          reload()
        }}
      >
        <p>{t('vehicles.deleteBody')}</p>
      </ConfirmDialog>
    </>
  )
}

function VehicleDialog({ vehicle, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const licences = useLicenceTypes()
  const [form, setForm] = useState({
    name: vehicle?.name ?? '',
    plate: vehicle?.plate ?? '',
    licence_type_code: vehicle?.licence_type_code ?? 'B',
    status: vehicle?.status ?? 'active',
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const v = {}
    if (!form.name.trim()) v.name = t('errors.required')
    if (!form.plate.trim()) v.plate = t('errors.required')
    setErrors(v)
    if (Object.keys(v).length) return
    setBusy(true)
    setServerError('')
    try {
      const body = { ...form, name: form.name.trim(), plate: form.plate.trim() }
      if (vehicle) await api.patch(`/vehicles/${vehicle.id}`, body)
      else await api.post('/vehicles', body)
      toast.success(t('vehicles.saved'))
      onSaved()
    } catch (err) {
      if (err.status === 422) {
        setErrors(fieldErrors(err, ['name', 'plate', 'licence_type_code', 'status']))
        if (!Object.keys(err.errors).length) setServerError(err.message)
      } else setServerError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const codes = licences.list.length ? licences.list.map((l) => l.code) : ['A', 'B']

  return (
    <Dialog
      open
      onClose={onClose}
      title={vehicle ? t('vehicles.editTitle') : t('vehicles.newTitle')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="vehicle-form" loading={busy}>{t('common.save')}</Button>
        </>
      }
    >
      <form id="vehicle-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {serverError ? <Alert tone="bad" role="alert">{serverError}</Alert> : null}
        <Input label={t('vehicles.name')} value={form.name} onChange={set('name')} error={errors.name} required placeholder={t('vehicles.namePlaceholder')} data-autofocus />
        <Input label={t('vehicles.plate')} dir="ltr" value={form.plate} onChange={set('plate')} error={errors.plate} required />
        <Select label={t('students.licence')} value={form.licence_type_code} onChange={set('licence_type_code')} error={errors.licence_type_code}>
          {codes.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select label={t('students.status')} value={form.status} onChange={set('status')} error={errors.status}>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </Select>
      </form>
    </Dialog>
  )
}
