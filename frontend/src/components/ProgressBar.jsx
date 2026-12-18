import cx from './cx.js'

export default function ProgressBar({ label, value, max, valueText, tone = 'accent', className }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2 text-meta">
        <span>{label}</span>
        <b className="tabular" dir="ltr">{valueText}</b>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(value, max)}
        aria-valuetext={valueText}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2"
      >
        <div className={cx('h-full rounded-full', tone === 'primary' ? 'bg-primary' : 'bg-accent')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
