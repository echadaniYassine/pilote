import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ACCEPT_ATTR, MAX_UPLOAD_BYTES, validateUpload } from '../lib/upload.js'
import { formatBytes } from '../lib/format.js'
import cx from './cx.js'
import Icon from './Icon.jsx'
import Pill from './Pill.jsx'

/**
 * File field with the 300 KB / JPG, PNG, PDF check done before sending.
 * Calls onChange(file) with a valid file, or onChange(null).
 */
export default function FileUpload({ label, hint, error, onChange, accept = ACCEPT_ATTR, imagesOnly = false, required, className }) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [localError, setLocalError] = useState('')
  const shown = localError || error
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  function onPick(e) {
    const picked = e.target.files?.[0] ?? null
    if (!picked) {
      setFile(null)
      setLocalError('')
      onChange?.(null)
      return
    }
    const opts = imagesOnly ? { mimes: ['image/jpeg', 'image/png'], exts: ['jpg', 'jpeg', 'png'] } : undefined
    const code = validateUpload(picked, opts)
    if (code) {
      setLocalError(
        code === 'size'
          ? t('upload.tooBig', { size: formatBytes(picked.size, i18n.language), max: formatBytes(MAX_UPLOAD_BYTES, i18n.language) })
          : code === 'type'
            ? t(imagesOnly ? 'upload.badTypeImage' : 'upload.badType')
            : t('upload.empty'),
      )
      setFile(null)
      onChange?.(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setLocalError('')
    setFile(picked)
    onChange?.(picked)
  }

  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-meta font-semibold">
        {label}
        {required ? <span aria-hidden="true" className="text-danger"> *</span> : null}
      </label>
      <div className={cx('relative flex items-center gap-3 rounded-card border-2 border-dashed bg-surface-2 p-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary', shown ? 'border-danger' : 'border-border')}>
        {/* The native input covers the box (invisible) so its "Choose file" text follows the app language. */}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          onChange={onPick}
          aria-invalid={shown ? true : undefined}
          aria-describedby={[hintId, shown ? errorId : null].filter(Boolean).join(' ')}
          className="peer absolute inset-0 size-full cursor-pointer opacity-0"
        />
        <span aria-hidden="true" className="shrink-0 rounded-control bg-primary-soft px-3 py-2 text-meta font-semibold text-primary peer-hover:bg-primary peer-hover:text-on-primary">
          {t('upload.choose')}
        </span>
        <span aria-hidden="true" className="min-w-0 truncate text-meta text-muted">
          {file ? <bdi>{file.name}</bdi> : t('upload.noFile')}
        </span>
      </div>
      {file ? (
        <div className="flex items-center gap-2.5 rounded-control border border-border bg-surface px-3 py-2.5">
          <Icon name="file" size={22} className="text-muted" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-meta font-semibold" dir="ltr">{file.name}</p>
            <p className="text-xs text-muted">{formatBytes(file.size, i18n.language)} · {(file.name.split('.').pop() || '').toUpperCase()}</p>
          </div>
          <Pill tone="ok">{t('upload.ready')}</Pill>
        </div>
      ) : null}
      <p id={hintId} className="text-xs text-muted">{hint ?? t(imagesOnly ? 'upload.hintImage' : 'upload.hint')}</p>
      {shown ? (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-xs text-danger">
          <Icon name="alert" size={14} className="mt-px" />
          <span>{shown}</span>
        </p>
      ) : null}
    </div>
  )
}
