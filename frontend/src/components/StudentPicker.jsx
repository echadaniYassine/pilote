import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApi } from '../lib/useApi.js'
import { useDebounced } from '../lib/useDebounced.js'
import { listOf } from '../lib/resource.js'
import { SearchInput } from './Field.jsx'
import Spinner from './Spinner.jsx'
import Icon from './Icon.jsx'

/** Search students by name or CIN and pick one (radio list). */
export default function StudentPicker({ value, onChange, error, label }) {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const query = useDebounced(q.trim(), 250)
  const { data, loading } = useApi(query.length >= 2 ? '/students' : null, { q: query, per_page: 8 })
  const results = listOf(data)
  const list = value && !results.some((s) => s.id === value.id) ? [value, ...results] : results

  return (
    <div className="flex flex-col gap-2">
      <SearchInput label={label ?? t('students.search')} placeholder={t('students.searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} />
      {loading ? <Spinner size={18} /> : null}
      {list.length ? (
        <fieldset className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-control border border-border p-1">
          <legend className="sr-only">{t('students.pick')}</legend>
          {list.map((s) => (
            <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 hover:bg-surface-2 has-checked:bg-primary-soft has-checked:text-primary">
              <input type="radio" name="student-picker" className="accent-primary" checked={value?.id === s.id} onChange={() => onChange(s)} />
              <span className="flex-1">
                <span className="font-semibold">{s.name}</span>
                <span className="ms-2 text-xs text-muted" dir="ltr">{s.cin}</span>
              </span>
              {s.licence_type?.code ? <span className="text-xs text-muted">{s.licence_type.code}</span> : null}
            </label>
          ))}
        </fieldset>
      ) : query.length >= 2 && !loading ? (
        <p className="text-meta text-muted">{t('students.noMatch')}</p>
      ) : null}
      {error ? (
        <p className="flex items-start gap-1.5 text-xs text-danger" role="alert">
          <Icon name="alert" size={14} className="mt-px" />
          {error}
        </p>
      ) : null}
    </div>
  )
}
