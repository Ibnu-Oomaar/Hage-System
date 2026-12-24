import './App.css'
import './styles/theme.css'

import {Navigate, Route, Routes} from 'react-router-dom'
import {
    AdminForgotPasswordPage,
    AdminLoginPage,
    AdminResetPasswordPage,
    AdminVerifyEmailPage,
    UserForgotPasswordPage,
    UserLoginPage,
    UserRegisterPage,
    UserResetPasswordPage,
    UserVerifyEmailPage,
} from './pages/AuthPages.jsx'
import {AdminAccountPage, UserAccountPage} from './pages/AccountPages.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<Navigate to="/signup" replace />} />
      <Route path="/login" element={<UserLoginPage />} />
      <Route path="/signup" element={<UserRegisterPage />} />
      <Route path="/verify-email" element={<UserVerifyEmailPage />} />
      <Route path="/forgot-password" element={<UserForgotPasswordPage />} />
      <Route path="/reset-password" element={<UserResetPasswordPage />} />
      <Route path="/account" element={<UserAccountPage />} />
      <Route path="/dashboard" element={<UserAccountPage />} />

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin/verify-email" element={<AdminVerifyEmailPage />} />
      <Route path="/admin/forgot-password" element={<AdminForgotPasswordPage />} />
      <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />
      <Route path="/admin/account" element={<AdminAccountPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}