import { Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { LoadingBlock } from '../components/Spinner.jsx'

/**
 * Page area of the shells: lazy screens load inside it, and after each
 * navigation focus moves to <main> so screen readers start at the new page.
 */
export default function PageOutlet() {
  const { pathname } = useLocation()
  // Remember the path we last handled, so the first render (and the second
  // effect run of StrictMode) does not steal focus from the page.
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current === pathname) return
    last.current = pathname
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])
  return (
    <Suspense fallback={<LoadingBlock />}>
      <Outlet />
    </Suspense>
  )
}
