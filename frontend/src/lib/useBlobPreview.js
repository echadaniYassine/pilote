import { useEffect, useState } from 'react'
import { api } from './api.js'

/** Fetch a protected file (receipt, document) and expose an object URL + MIME type. */
export function useBlobPreview(url) {
  const [state, setState] = useState({ url: null, src: null, type: null, error: null })

  useEffect(() => {
    if (!url) return undefined
    let objectUrl = null
    let alive = true
    api
      .blob(url)
      .then((blob) => {
        if (!alive) return
        objectUrl = URL.createObjectURL(blob)
        setState({ url, src: objectUrl, type: blob.type || '', error: null })
      })
      .catch((error) => alive && setState({ url, src: null, type: null, error }))
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  const current = state.url === url
  return {
    src: current ? state.src : null,
    type: current ? state.type : null,
    error: current ? state.error : null,
    loading: !!url && !current,
  }
}
