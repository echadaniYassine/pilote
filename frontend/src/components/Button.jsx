import { forwardRef } from 'react'
import cx from './cx.js'
import Icon from './Icon.jsx'
import Spinner from './Spinner.jsx'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover border-transparent',
  ghost: 'bg-surface text-text border-border hover:bg-surface-2',
  success: 'bg-success text-on-success border-transparent hover:opacity-90',
  danger: 'bg-surface text-danger border-danger hover:bg-danger-soft',
  subtle: 'bg-transparent text-primary border-transparent hover:bg-primary-soft',
  accent: 'bg-accent text-on-accent border-transparent hover:opacity-90',
}
const SIZES = {
  sm: 'h-8 px-3 text-meta gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
}

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', icon, iconEnd, loading = false, block = false, className, children, type = 'button', disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center whitespace-nowrap rounded-control border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size={size === 'sm' ? 14 : 18} /> : icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      {children}
      {iconEnd ? <Icon name={iconEnd} size={size === 'sm' ? 16 : 18} /> : null}
    </button>
  )
})

export default Button

/** Square icon-only button; `label` is required for an accessible name. */
export const IconButton = forwardRef(function IconButton({ icon, label, size = 'md', className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'relative grid shrink-0 place-items-center rounded-control border border-border bg-surface text-muted hover:bg-surface-2 hover:text-text',
        size === 'sm' ? 'size-9' : 'size-10',
        className,
      )}
      {...props}
    >
      <Icon name={icon} size={size === 'sm' ? 18 : 20} />
      {children}
    </button>
  )
})
