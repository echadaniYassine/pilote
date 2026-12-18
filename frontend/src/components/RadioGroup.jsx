import { useId } from 'react'
import cx from './cx.js'
import Icon from './Icon.jsx'

/** Segmented radio buttons inside a fieldset with a visible legend. */
export default function RadioGroup({ legend, name, value, onChange, options, error, className }) {
  const id = useId()
  return (
    <fieldset className={cx('flex flex-col gap-1.5', className)} aria-describedby={error ? `${id}-err` : undefined}>
      <legend className="mb-1.5 text-meta font-semibold">{legend}</legend>
      <div className="flex rounded-control border border-border bg-surface-2 p-0.5">
        {options.map((opt) => (
          <label
            key={opt.value}
            className="flex-1 cursor-pointer rounded-md px-3 py-1.5 text-center text-meta font-semibold text-muted has-checked:bg-surface has-checked:text-primary has-checked:shadow-card has-focus-visible:outline-3 has-focus-visible:outline-focus"
          >
            <input type="radio" className="sr-only" name={name ?? id} value={opt.value} checked={value === opt.value} onChange={() => onChange(opt.value)} />
            {opt.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-err`} className="flex items-start gap-1.5 text-xs text-danger">
          <Icon name="alert" size={14} className="mt-px" />
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
