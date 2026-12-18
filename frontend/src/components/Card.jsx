import cx from './cx.js'

export default function Card({ as: Tag = 'section', className, padded = true, children, ...props }) {
  return (
    <Tag className={cx('rounded-card border border-border bg-surface shadow-card', padded && 'p-5', className)} {...props}>
      {children}
    </Tag>
  )
}

export function CardTitle({ as: Tag = 'h2', className, children, ...props }) {
  return (
    <Tag className={cx('text-title font-semibold', className)} {...props}>
      {children}
    </Tag>
  )
}
