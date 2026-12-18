import { useTranslation } from 'react-i18next'
import cx from './cx.js'

const TONES = {
  ok: 'bg-success-soft text-success',
  warn: 'bg-warning-soft text-warning',
  bad: 'bg-danger-soft text-danger',
  info: 'bg-primary-soft text-primary',
  teal: 'bg-accent-soft text-accent',
  neutral: 'bg-surface-2 text-muted',
}

export default function Pill({ tone = 'neutral', className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

const STATUS_TONES = {
  pending: 'warn',
  requested: 'warn',
  open: 'warn',
  missing: 'warn',
  incomplete: 'warn',
  maintenance: 'warn',
  valid: 'ok',
  passed: 'ok',
  completed: 'ok',
  complete: 'ok',
  active: 'ok',
  approved: 'teal',
  answered: 'info',
  rejected: 'bad',
  refused: 'bad',
  failed: 'bad',
  cancelled: 'neutral',
  closed: 'neutral',
  archived: 'neutral',
  retired: 'neutral',
}

/** Status pill: tone from the status value, text always shown (not colour only). */
export function StatusBadge({ status, className }) {
  const { t } = useTranslation()
  if (!status) return null
  return (
    <Pill tone={STATUS_TONES[status] ?? 'neutral'} className={className}>
      {t(`status.${status}`, { defaultValue: status })}
    </Pill>
  )
}
