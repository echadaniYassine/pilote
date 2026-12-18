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
import Students from './pages/staff/Students.jsx'
import StudentDetail from './pages/staff/StudentDetail.jsx'
import StudentDocuments from './pages/student/Documents.jsx'
import StudentPayments from './pages/student/Payments.jsx'
import PaymentsQueue from './pages/staff/PaymentsQueue.jsx'
import Vehicles from './pages/staff/Vehicles.jsx'
import Planner from './pages/staff/Planner.jsx'
import StudentLessons from './pages/student/Lessons.jsx'
import StudentDashboard from './pages/student/Dashboard.jsx'
import StudentExams from './pages/student/Exams.jsx'
import AdminDashboard from './pages/staff/AdminDashboard.jsx'
import Exams from './pages/staff/Exams.jsx'

const VIEW_STUDENTS = ['students.view_all', 'students.view_own']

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
        <Route path="exams" element={<ByRole student={<StudentExams />} staff={<RequirePermission any={['exams.record']}><Exams /></RequirePermission>} />} />
        <Route path="students" element={<ByRole staff={<RequirePermission any={VIEW_STUDENTS}><Students /></RequirePermission>} />} />
        <Route path="students/:id" element={<ByRole staff={<RequirePermission any={VIEW_STUDENTS}><StudentDetail /></RequirePermission>} />} />
        <Route path="documents" element={<ByRole student={<StudentDocuments />} />} />
        <Route path="payments" element={<ByRole student={<StudentPayments />} staff={<RequirePermission any={['payments.verify', 'payments.record']}><PaymentsQueue /></RequirePermission>} />} />
        <Route path="lessons" element={<ByRole student={<StudentLessons />} />} />
        <Route path="planner" element={<ByRole staff={<RequirePermission any={['schedule.view_all', 'schedule.view_own']}><Planner /></RequirePermission>} />} />
        <Route path="vehicles" element={<ByRole staff={<RequirePermission any={['vehicles.manage']}><Vehicles /></RequirePermission>} />} />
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
