import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext.jsx'
import { ByRole, GuestOnly, RequireAuth, RequirePermission } from './auth/guards.jsx'
import { ToastProvider } from './components/Toast.jsx'
import AppShell from './layouts/AppShell.jsx'
import Login from './pages/auth/Login.jsx'
import ChangePassword from './pages/auth/ChangePassword.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Home />} />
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

// Re-exported for screens added later.
export { ByRole, RequirePermission }
