import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext.jsx'
import { ByRole, GuestOnly, RequireAuth, RequirePermission } from './auth/guards.jsx'
import { ToastProvider } from './components/Toast.jsx'
import AppShell from './layouts/AppShell.jsx'
import Login from './pages/auth/Login.jsx'
import ChangePassword from './pages/auth/ChangePassword.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import ResetPassword from './pages/auth/ResetPassword.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'

// Screens are loaded on demand: a student never downloads the staff screens.
const StudentDashboard = lazy(() => import('./pages/student/Dashboard.jsx'))
const StudentDocuments = lazy(() => import('./pages/student/Documents.jsx'))
const StudentPayments = lazy(() => import('./pages/student/Payments.jsx'))
const StudentLessons = lazy(() => import('./pages/student/Lessons.jsx'))
const StudentExams = lazy(() => import('./pages/student/Exams.jsx'))
const StudentCertificate = lazy(() => import('./pages/student/Certificate.jsx'))
const StudentSupport = lazy(() => import('./pages/student/Support.jsx'))
const AdminDashboard = lazy(() => import('./pages/staff/AdminDashboard.jsx'))
const Students = lazy(() => import('./pages/staff/Students.jsx'))
const StudentDetail = lazy(() => import('./pages/staff/StudentDetail.jsx'))
const PaymentsQueue = lazy(() => import('./pages/staff/PaymentsQueue.jsx'))
const Planner = lazy(() => import('./pages/staff/Planner.jsx'))
const Vehicles = lazy(() => import('./pages/staff/Vehicles.jsx'))
const Exams = lazy(() => import('./pages/staff/Exams.jsx'))
const Certificates = lazy(() => import('./pages/staff/Certificates.jsx'))
const StaffSupport = lazy(() => import('./pages/staff/Support.jsx'))
const Users = lazy(() => import('./pages/staff/Users.jsx'))
const Settings = lazy(() => import('./pages/staff/Settings.jsx'))
const Permissions = lazy(() => import('./pages/staff/Permissions.jsx'))
const AuditLog = lazy(() => import('./pages/staff/AuditLog.jsx'))

const VIEW_STUDENTS = ['students.view_all', 'students.view_own']

function Staff({ any, children }) {
  return <ByRole staff={<RequirePermission any={any}>{children}</RequirePermission>} />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
      <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
      <Route path="/change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="dashboard" element={<ByRole student={<StudentDashboard />} staff={<RequirePermission any={['dashboard.view']}><AdminDashboard /></RequirePermission>} />} />
        <Route path="students" element={<Staff any={VIEW_STUDENTS}><Students /></Staff>} />
        <Route path="students/:id" element={<Staff any={VIEW_STUDENTS}><StudentDetail /></Staff>} />
        <Route path="documents" element={<ByRole student={<StudentDocuments />} />} />
        <Route path="payments" element={<ByRole student={<StudentPayments />} staff={<RequirePermission any={['payments.verify', 'payments.record']}><PaymentsQueue /></RequirePermission>} />} />
        <Route path="lessons" element={<ByRole student={<StudentLessons />} />} />
        <Route path="planner" element={<Staff any={['schedule.view_all', 'schedule.view_own']}><Planner /></Staff>} />
        <Route path="vehicles" element={<Staff any={['vehicles.manage']}><Vehicles /></Staff>} />
        <Route path="exams" element={<ByRole student={<StudentExams />} staff={<RequirePermission any={['exams.record']}><Exams /></RequirePermission>} />} />
        <Route path="certificate" element={<ByRole student={<StudentCertificate />} />} />
        <Route path="certificates" element={<Staff any={['certificates.generate']}><Certificates /></Staff>} />
        <Route path="support" element={<ByRole student={<StudentSupport />} staff={<RequirePermission any={['tickets.answer']}><StaffSupport /></RequirePermission>} />} />
        <Route path="users" element={<Staff any={['users.manage']}><Users /></Staff>} />
        <Route path="settings" element={<Staff any={['settings.edit']}><Settings /></Staff>} />
        <Route path="permissions" element={<Staff any={['permissions.manage']}><Permissions /></Staff>} />
        <Route path="audit" element={<Staff any={['audit.view']}><AuditLog /></Staff>} />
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
