import { Navigate, Route } from 'react-router-dom'
import PublicLayout from '../layouts/PublicLayout.jsx'
import DepartmentDetailsPage from '../pages/public/DepartmentDetailsPage.jsx'
import DepartmentsPage from '../pages/public/DepartmentsPage.jsx'
import FacultiesPage from '../pages/public/FacultiesPage.jsx'
import FacultyDetailsPage from '../pages/public/FacultyDetailsPage.jsx'
import GuidancePage from '../pages/public/GuidancePage.jsx'
import HomePage from '../pages/public/HomePage.jsx'
import HowItWorksPage from '../pages/public/HowItWorksPage.jsx'
import NotFoundPage from '../pages/public/NotFoundPage.jsx'
import UniversitiesPage from '../pages/public/UniversitiesPage.jsx'
import UniversityDetailsPage from '../pages/public/UniversityDetailsPage.jsx'
import { GuestOnly } from './guards.jsx'
import * as Page from './lazyPages.js'

export const publicRoutes = (
  <>
    <Route element={<PublicLayout />}>
      <Route index element={<HomePage />} />
      <Route path="universities" element={<UniversitiesPage />} />
      <Route path="universities/:universityId" element={<UniversityDetailsPage />} />
      <Route path="departments" element={<DepartmentsPage />} />
      <Route path="departments/:departmentId" element={<DepartmentDetailsPage />} />
      <Route path="faculties" element={<FacultiesPage />} />
      <Route path="faculties/:facultyId" element={<FacultyDetailsPage />} />
      <Route path="about" element={<Page.About />} />
      <Route path="how-it-works" element={<HowItWorksPage />} />
      <Route path="features" element={<Page.Features />} />
      <Route path="faq" element={<Page.Faq />} />
      <Route path="contact" element={<Page.Contact />} />
      <Route path="guidance" element={<GuidancePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    <Route element={<GuestOnly audience="user" />}>
      <Route path="login" element={<Page.UserLogin />} />
      <Route path="register" element={<Page.UserRegister />} />
    </Route>
    <Route path="signup" element={<Navigate to="/register" replace />} />
    <Route path="verify-email" element={<Page.UserVerifyEmail />} />
    <Route path="forgot-password" element={<Page.UserForgotPassword />} />
    <Route path="reset-password" element={<Page.UserResetPassword />} />

    <Route element={<GuestOnly audience="admin" />}>
      <Route path="admin/login" element={<Page.AdminLogin />} />
    </Route>
    <Route path="admin/verify-email" element={<Page.AdminVerifyEmail />} />
    <Route path="admin/forgot-password" element={<Page.AdminForgotPassword />} />
    <Route path="admin/reset-password" element={<Page.AdminResetPassword />} />
  </>
)
