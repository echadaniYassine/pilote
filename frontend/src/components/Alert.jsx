import cx from './cx.js'
import Icon from './Icon.jsx'

const TONES = {
  info: ['bg-primary-soft text-primary', 'info'],
  warn: ['bg-warning-soft text-warning', 'alert'],
  bad: ['bg-danger-soft text-danger', 'alert'],
  ok: ['bg-success-soft text-success', 'check'],
}

export default function Alert({ tone = 'info', icon, title, children, className, role, action }) {
  const [classes, defaultIcon] = TONES[tone]
  return (
    <div role={role} className={cx('flex items-start gap-2.5 rounded-control px-3.5 py-3 text-meta', classes, className)}>
      <Icon name={icon ?? defaultIcon} size={18} className="mt-px" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {action}
    </div>
  )
}
