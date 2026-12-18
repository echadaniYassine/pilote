import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './context.js'
import { api, ensureCsrf } from '../lib/api.js'
import i18n from '../i18n/index.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/me')
      setUser(res?.user ?? null)
      return res?.user ?? null
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let alive = true
    api
      .get('/me')
      .then((res) => alive && setUser(res?.user ?? null))
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const onUnauth = () =>
      setUser((current) => {
        if (current) setExpired(true)
        return null
      })
    window.addEventListener('pilote:unauthenticated', onUnauth)
    return () => window.removeEventListener('pilote:unauthenticated', onUnauth)
  }, [])

  const login = useCallback(async ({ email, password, remember }) => {
    await ensureCsrf()
    const res = await api.post('/login', { email, password, remember: !!remember })
    const next = res?.user ?? null
    setExpired(false)
    setUser(next)
    return next
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/logout')
    } finally {
      setUser(null)
    }
  }, [])

  // Keep the server-side locale (emails, notifications) in step with the UI.
  useEffect(() => {
    if (!user) return undefined
    const onChange = (lang) => {
      if (lang !== user.locale) {
        api.put('/me/locale', { locale: lang }).catch(() => {})
        setUser((u) => (u ? { ...u, locale: lang } : u))
      }
    }
    i18n.on('languageChanged', onChange)
    return () => i18n.off('languageChanged', onChange)
  }, [user])

  const can = useCallback(
    (...perms) => !!user && Array.isArray(user.permissions) && perms.some((p) => user.permissions.includes(p)),
    [user],
  )

  const value = useMemo(() => ({ user, loading, expired, login, logout, refresh, setUser, can }), [user, loading, expired, login, logout, refresh, can])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
