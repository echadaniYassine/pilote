import { Navigate } from 'react-router'
import { useAuth } from '../auth/context.js'
import { homePath } from '../layouts/nav.js'

export default function Home() {
  const { user, can } = useAuth()
  return <Navigate to={homePath(user, can)} replace />
}
