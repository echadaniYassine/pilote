import Icon from './Icon.jsx'

export default function Logo({ compact = false }) {
  if (compact) {
    return (
      <span className="grid size-9 place-items-center rounded-control bg-primary text-on-primary" aria-hidden="true">
        <Icon name="steer" size={20} />
      </span>
    )
  }
  return (
    <span className="flex items-center gap-2.5 text-xl font-bold text-primary">
      <Icon name="steer" size={26} />
      <span>Pilote</span>
    </span>
  )
}
