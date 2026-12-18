import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext.jsx'
import { ByRole, GuestOnly, RequireAuth, RequirePermission } from './auth/guards.jsx'
import { ToastProvider } from './components/Toast.jsx'
import AppShell from './layouts/AppShell.jsx'
import Login from './pages/auth/Login.jsx'
import ChangePassword from './pages/auth/ChangePassword.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import Students from './pages/staff/Students.jsx'
import StudentDetail from './pages/staff/StudentDetail.jsx'
import StudentDocuments from './pages/student/Documents.jsx'

const VIEW_STUDENTS = ['students.view_all', 'students.view_own']

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="students" element={<ByRole staff={<RequirePermission any={VIEW_STUDENTS}><Students /></RequirePermission>} />} />
        <Route path="students/:id" element={<ByRole staff={<RequirePermission any={VIEW_STUDENTS}><StudentDetail /></RequirePermission>} />} />
        <Route path="documents" element={<ByRole student={<StudentDocuments />} />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
