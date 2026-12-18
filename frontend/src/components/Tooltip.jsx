import { useId } from 'react'
import cx from './cx.js'

/** Small tooltip shown on hover and keyboard focus (the trigger is focusable). */
export default function Tooltip({ text, children, className }) {
  const id = useId()
  return (
    <span className={cx('group relative inline-flex', className)} tabIndex={0} aria-describedby={id}>
      {children}
      <span
        role="tooltip"
        id={id}
        className="pointer-events-none invisible absolute bottom-full start-1/2 z-20 mb-2 w-max max-w-56 -translate-x-1/2 rounded-md bg-text px-2.5 py-1.5 text-xs font-normal text-surface opacity-0 shadow-pop transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 rtl:translate-x-1/2"
      >
        {text}
      </span>
    </span>
  )
}
