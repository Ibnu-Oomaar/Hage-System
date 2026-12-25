import { Navigate, Route } from 'react-router-dom'
import AdminLayout from '../layouts/AdminLayout.jsx'
import { RequireSession } from './guards.jsx'
import * as Page from './lazyPages.js'

export const adminRoutes = (
  <Route path="admin" element={<RequireSession audience="admin" />}>
    <Route element={<AdminLayout />}>
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="dashboard" element={<Page.AdminDashboard />} />
      <Route path="universities" element={<Page.AdminUniversities />} />
      <Route path="departments" element={<Page.AdminDepartments />} />
      <Route path="faculties" element={<Page.AdminFaculties />} />
      <Route path="career-paths" element={<Page.AdminCareerPaths />} />
      <Route path="assessment-questions" element={<Page.AdminQuestions />} />
      <Route path="reports" element={<Page.AdminReports />} />
      <Route path="advisors" element={<Page.AdminAdvisors />} />
      <Route path="users" element={<Page.AdminUsers />} />
      <Route path="account" element={<Page.AdminAccount />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Route>
  </Route>
)
