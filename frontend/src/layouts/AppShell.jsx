import { useAuth, isStudent } from '../auth/context.js'
import StaffLayout from './StaffLayout.jsx'
import StudentLayout from './StudentLayout.jsx'

/** Picks the phone-first student layout or the staff sidebar layout. */
export default function AppShell() {
  const { user } = useAuth()
  return isStudent(user) ? <StudentLayout /> : <StaffLayout />
}
