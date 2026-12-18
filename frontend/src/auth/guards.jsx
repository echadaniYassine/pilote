import { Navigate, useLocation } from 'react-router'
import { useAuth, isStudent } from './context.js'
import Spinner from '../components/Spinner.jsx'
import Forbidden from '../pages/Forbidden.jsx'

export function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner />
    </div>
  )
}

/** Signed-in users only. Forces the password change screen first. */
export function RequireAuth({ children }) {
  const { user, loading, expired } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, expired }} />
  if (user.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }
  return children
}

export function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (user) return <Navigate to="/" replace />
  return children
}

/** Needs at least one of the listed permissions. */
export function RequirePermission({ any = [], children }) {
  const { can } = useAuth()
  if (any.length && !can(...any)) return <Forbidden />
  return children
}

/** Renders the student or the staff version of a screen at the same URL. */
export function ByRole({ student, staff }) {
  const { user } = useAuth()
  if (isStudent(user)) return student ?? <Forbidden />
  return staff ?? <Forbidden />
}
