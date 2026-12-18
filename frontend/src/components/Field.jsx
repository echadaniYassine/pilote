import { forwardRef, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from './cx.js'
import Icon from './Icon.jsx'

/** Label + control + hint + error, wired with ids and aria attributes. */
export function Field({ label, hint, error, required, optional, id, className, children, labelClassName }) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const { t } = useTranslation()
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className={cx('text-meta font-semibold', labelClassName)}>
        {label}
        {required ? <span aria-hidden="true" className="text-danger"> *</span> : null}
        {optional ? <span className="font-normal text-muted"> ({t('common.optional')})</span> : null}
      </label>
      {children({ id: fieldId, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })}
      {hint ? <p id={hintId} className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-xs text-danger">
          <Icon name="alert" size={14} className="mt-px" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}

const controlClass = (invalid) =>
  cx(
    'w-full rounded-control border bg-surface px-3 text-sm text-text placeholder:text-muted disabled:opacity-60',
    invalid ? 'border-danger' : 'border-border',
  )

export const Input = forwardRef(function Input({ label, hint, error, required, optional, id, className, inputClassName, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error} required={required} optional={optional} id={id} className={className}>
      {(a11y) => <input ref={ref} className={cx(controlClass(error), 'h-11', inputClassName)} {...a11y} {...props} />}
    </Field>
  )
})

export const PasswordInput = forwardRef(function PasswordInput({ label, hint, error, required, id, className, ...props }, ref) {
  const [shown, setShown] = useState(false)
  const { t } = useTranslation()
  return (
    <Field label={label} hint={hint} error={error} required={required} id={id} className={className}>
      {(a11y) => (
        <div className="relative">
          <input ref={ref} type={shown ? 'text' : 'password'} className={cx(controlClass(error), 'h-11 pe-11')} {...a11y} {...props} />
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? t('common.hidePassword') : t('common.showPassword')}
            aria-pressed={shown}
            className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-control text-muted hover:text-text"
          >
            <Icon name={shown ? 'eyeOff' : 'eye'} size={18} />
          </button>
        </div>
      )}
    </Field>
  )
})

export const Select = forwardRef(function Select({ label, hint, error, required, optional, id, className, children, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error} required={required} optional={optional} id={id} className={className}>
      {(a11y) => (
        <select ref={ref} className={cx(controlClass(error), 'h-11 pe-8')} {...a11y} {...props}>
          {children}
        </select>
      )}
    </Field>
  )
})

export const Textarea = forwardRef(function Textarea({ label, hint, error, required, optional, id, className, rows = 4, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error} required={required} optional={optional} id={id} className={className}>
      {(a11y) => <textarea ref={ref} rows={rows} className={cx(controlClass(error), 'py-2.5')} {...a11y} {...props} />}
    </Field>
  )
})

export function Checkbox({ label, className, ...props }) {
  return (
    <label className={cx('inline-flex items-center gap-2 text-sm', className)}>
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      <span>{label}</span>
    </label>
  )
}

/** Visible-label search field. */
export function SearchInput({ label, className, ...props }) {
  const autoId = useId()
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={autoId} className="text-meta font-semibold">{label}</label>
      <div className="relative">
        <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted" />
        <input id={autoId} type="search" className={cx(controlClass(false), 'h-10 bg-surface-2 ps-10')} {...props} />
      </div>
    </div>
  )
}
