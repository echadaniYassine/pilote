import { useApi } from './useApi.js'
import { listOf, unwrap } from './resource.js'

export function useLicenceTypes() {
  const res = useApi('/licence-types')
  return { ...res, list: listOf(res.data) }
}

export function useInstructors(enabled = true) {
  const res = useApi(enabled ? '/instructors' : null)
  return { ...res, list: listOf(res.data) }
}

export function useVehicles(enabled = true) {
  const res = useApi(enabled ? '/vehicles' : null, { per_page: 100 })
  return { ...res, list: listOf(res.data) }
}

/** The signed-in student's own StudentResource. */
export function useMyStudent() {
  const res = useApi('/me/student')
  return { ...res, student: res.data ? unwrap(res.data) : null }
}

export function useSettings() {
  const res = useApi('/settings')
  return { ...res, settings: res.data ? unwrap(res.data) : null }
}
