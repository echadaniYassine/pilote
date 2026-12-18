import { useState } from 'react'

/** The time when the component mounted (stable across renders). */
export function useNow() {
  const [now] = useState(() => new Date())
  return now
}
