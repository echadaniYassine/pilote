import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { api } from '../lib/api.js'

const SOURCES = [
  { key: 'payments', perm: 'payments.verify', path: '/payments', query: { status: 'pending', per_page: 1 } },
  { key: 'lessons', perm: 'lessons.approve', path: '/lessons', query: { status: 'requested', per_page: 1 } },
  { key: 'tickets', perm: 'tickets.answer', path: '/tickets', query: { status: 'open', per_page: 1 } },
]

/** Pending counts for the sidebar badges (refreshed on navigation). */
export default function useNavCounts(can) {
  const [counts, setCounts] = useState({})
  const { pathname } = useLocation()
  const allowed = SOURCES.filter((s) => can(s.perm))
  const key = allowed.map((s) => s.key).join(',')

  useEffect(() => {
    let alive = true
    SOURCES.filter((s) => key.split(',').includes(s.key)).forEach((s) => {
      api
        .get(s.path, { query: s.query })
        .then((res) => {
          const total = res?.meta?.total ?? (Array.isArray(res?.data) ? res.data.length : 0)
          if (alive) setCounts((c) => ({ ...c, [s.key]: total }))
        })
        .catch(() => {})
    })
    return () => {
      alive = false
    }
  }, [key, pathname])

  return counts
}
