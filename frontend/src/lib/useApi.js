import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

/**
 * Load JSON from a GET endpoint. `path` null skips loading.
 * Returns { data, error, loading, reload, setData }.
 * The previous data stays visible while a new request runs.
 */
export function useApi(path, query) {
  const [tick, setTick] = useState(0)
  const queryKey = JSON.stringify(query ?? null)
  const key = path ? `${path}|${queryKey}|${tick}` : null
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    api
      .get(path, { query: JSON.parse(queryKey), signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data, error: null })
      })
      .catch((error) => {
        if (error?.name === 'AbortError' || controller.signal.aborted) return
        setState((s) => ({ key, data: s.data, error }))
      })
    return () => controller.abort()
    // `key` already contains path, query and the reload counter.
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => setTick((n) => n + 1), [])
  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  }, [])

  return {
    data: key ? state.data : null,
    error: key && state.key === key ? state.error : null,
    loading: !!key && state.key !== key,
    reload,
    setData,
  }
}
