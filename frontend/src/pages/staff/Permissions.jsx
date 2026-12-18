import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../auth/context.js'
import { api } from '../../lib/api.js'
import { useApi } from '../../lib/useApi.js'
import { listOf } from '../../lib/resource.js'
import { formatDateTime } from '../../lib/format.js'
import { errorText } from '../../lib/errors.js'
import { diffMatrix, isOwnScoped, permKey } from '../../lib/permissions.js'
import PageHeader from '../../components/PageHeader.jsx'
import Card, { CardTitle } from '../../components/Card.jsx'
import Button from '../../components/Button.jsx'
import Alert from '../../components/Alert.jsx'
import Icon from '../../components/Icon.jsx'
import Tooltip from '../../components/Tooltip.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { LoadingBlock } from '../../components/Spinner.jsx'
import cx from '../../components/cx.js'
import { useToast } from '../../components/toastContext.js'

function Box({ state }) {
  // Visual-only sample for the legend.
  const styles = {
    on: 'border-primary bg-primary text-on-primary',
    own: 'border-accent bg-accent-soft text-accent',
    lock: 'border-border bg-surface-2 text-muted',
    off: 'border-border bg-surface',
  }
  return (
    <span aria-hidden="true" className={cx('grid size-5 shrink-0 place-items-center rounded-md border-[1.5px]', styles[state])}>
      {state === 'on' || state === 'own' ? <Icon name="check" size={14} /> : state === 'lock' ? <Icon name="lock" size={12} /> : null}
    </span>
  )
}

export default function Permissions() {
  const { t, i18n } = useTranslation()
  const { can, refresh } = useAuth()
  const toast = useToast()
  const { data, error, loading, reload, setData } = useApi('/permissions')
  const history = useApi(can('audit.view') ? '/audit-logs' : null, { action: 'role.permissions_changed', per_page: 5 })
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const matrix = data?.matrix ?? {}
  const roles = data?.roles ?? []
  const permissions = data?.permissions ?? []
  const locked = data?.locked ?? {}
  const current = draft ?? matrix
  const changes = data ? diffMatrix(matrix, current, roles) : []
  const dirty = changes.length > 0

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (loading && !data) return <LoadingBlock />
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return null

  const permLabel = (name) => t(`permissions.names.${permKey(name)}`, { defaultValue: name })
  const groups = []
  permissions.forEach((p) => {
    let g = groups.find((x) => x.group === p.group)
    if (!g) groups.push((g = { group: p.group, items: [] }))
    g.items.push(p.name)
  })

  function toggle(role, permission) {
    setSaveError('')
    setDraft((d) => {
      const base = d ?? matrix
      const set = new Set(base[role] ?? [])
      if (set.has(permission)) set.delete(permission)
      else set.add(permission)
      return { ...base, [role]: [...set] }
    })
  }

  async function save() {
    setSaving(true)
    setSaveError('')
    const changedRoles = [...new Set(changes.map((c) => c.role))]
    try {
      let latest = null
      for (const role of changedRoles) {
        latest = await api.put(`/roles/${role}/permissions`, { permissions: [...(current[role] ?? [])].sort() })
      }
      if (latest?.matrix) setData(latest)
      else reload()
      setDraft(null)
      toast.success(t('permissions.saved'))
      history.reload()
      refresh?.()
    } catch (err) {
      setSaveError(err.field?.('permissions') || errorText(t, err))
      reload()
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title={t('permissions.title')} sub={t('permissions.sub')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 overflow-x-auto rounded-card border border-border bg-surface shadow-card">
          <table className="w-full min-w-160 border-collapse text-sm">
            <caption className="sr-only">{t('permissions.caption')}</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[44%] border-b border-border bg-surface-2 px-3.5 py-2.5 text-start text-xs font-semibold text-muted">{t('permissions.permission')}</th>
                {roles.map((r) => (
                  <th key={r} scope="col" className="border-b border-border bg-surface-2 px-3.5 py-2.5 text-center text-xs font-semibold text-muted">{t(`roles.${r}`)}</th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.group}>
                <tr>
                  <th scope="colgroup" colSpan={roles.length + 1} className="border-b border-border bg-bg px-3.5 py-1.5 text-start text-tiny font-semibold tracking-widest text-muted uppercase">
                    {t(`permissions.groups.${g.group}`, { defaultValue: g.group })}
                  </th>
                </tr>
                {g.items.map((p) => (
                  <tr key={p}>
                    <th scope="row" className="border-b border-border px-3.5 py-2 text-start font-normal">
                      {permLabel(p)}
                      <span className="block text-tiny text-muted" dir="ltr">{p}</span>
                    </th>
                    {roles.map((role) => {
                      const checked = (current[role] ?? []).includes(p)
                      const isLocked = (locked[role] ?? []).includes(p)
                      const own = isOwnScoped(p, role)
                      const changed = changes.some((c) => c.role === role && c.permission === p)
                      const name = `${t(`roles.${role}`)}: ${permLabel(p)}`
                      return (
                        <td key={role} className={cx('border-b border-border px-3.5 py-2 text-center', changed && 'bg-warning-soft')}>
                          {isLocked ? (
                            <Tooltip text={t('permissions.lockedTip')}>
                              <span role="img" aria-label={`${name} · ${t('permissions.locked')}`} data-locked="true" className="grid size-5 place-items-center rounded-md border-[1.5px] border-border bg-surface-2 text-muted">
                                <Icon name="lock" size={12} />
                              </span>
                            </Tooltip>
                          ) : (
                            <label className="relative inline-grid size-6 cursor-pointer place-items-center" title={own && checked ? t('permissions.ownTip') : undefined}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(role, p)}
                                aria-label={own ? `${name} · ${t('permissions.ownShort')}` : name}
                                className={cx(
                                  'peer size-5 cursor-pointer appearance-none rounded-md border-[1.5px] border-border bg-surface',
                                  own ? 'checked:border-accent checked:bg-accent-soft' : 'checked:border-primary checked:bg-primary',
                                )}
                              />
                              <Icon name="check" size={14} className={cx('pointer-events-none absolute hidden peer-checked:block', own ? 'text-accent' : 'text-on-primary')} />
                            </label>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <div className="flex flex-col gap-3">
          <Card>
            <CardTitle>{t('permissions.legend')}</CardTitle>
            <ul className="mt-3 flex flex-col gap-2.5 text-meta">
              <li className="flex items-start gap-2.5"><Box state="on" />{t('permissions.legendOn')}</li>
              <li className="flex items-start gap-2.5"><Box state="own" />{t('permissions.legendOwn')}</li>
              <li className="flex items-start gap-2.5"><Box state="lock" />{t('permissions.legendLock')}</li>
              <li className="flex items-start gap-2.5"><Box state="off" />{t('permissions.legendOff')}</li>
            </ul>
          </Card>
          <div aria-live="polite">
            {dirty ? (
              <Alert tone="warn" title={t('permissions.unsaved', { n: changes.length })}>
                <ul className="mt-1 list-disc ps-4">
                  {changes.map((c) => (
                    <li key={`${c.role}-${c.permission}`}>
                      {t(`roles.${c.role}`)} · {c.granted ? '+' : '−'} {permLabel(c.permission)}
                    </li>
                  ))}
                </ul>
              </Alert>
            ) : null}
          </div>
          {saveError ? <Alert tone="bad" role="alert">{saveError}</Alert> : null}
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" disabled={!dirty || saving} onClick={() => setDraft(null)}>{t('permissions.discard')}</Button>
            <Button className="flex-1" disabled={!dirty} loading={saving} onClick={save}>{t('permissions.save')}</Button>
          </div>
          {can('audit.view') ? (
            <Card>
              <CardTitle>{t('permissions.recent')}</CardTitle>
              <ul className="mt-2 flex flex-col gap-1.5 text-xs text-muted">
                {listOf(history.data).length ? (
                  listOf(history.data).map((l) => (
                    <li key={l.id}>
                      <span className="tabular">{formatDateTime(l.created_at, i18n.language)}</span> · {l.user?.name ?? '—'}
                      {l.new_values?.role ? ` · ${t(`roles.${l.new_values.role}`, { defaultValue: l.new_values.role })}` : ''}
                    </li>
                  ))
                ) : (
                  <li>{t('permissions.noRecent')}</li>
                )}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  )
}
