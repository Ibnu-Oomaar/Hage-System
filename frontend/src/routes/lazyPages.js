/*
 * Account and signed-in screens are loaded on demand, so visitors download only
 * the public pages they open, and students never download the admin screens.
 */
import { lazy } from 'react'

export const About = lazy(() => import('../pages/public/AboutPage.jsx'))
export const Features = lazy(() => import('../pages/public/FeaturesPage.jsx'))
export const Faq = lazy(() => import('../pages/public/FaqPage.jsx'))
export const Contact = lazy(() => import('../pages/public/ContactPage.jsx'))

export const Dashboard = lazy(() => import('../pages/user/DashboardPage.jsx'))
export const Assessment = lazy(() => import('../pages/user/AssessmentPage.jsx'))
export const AssessmentDetails = lazy(() => import('../pages/user/AssessmentDetailsPage.jsx'))
export const Recommendations = lazy(() => import('../pages/user/RecommendationsPage.jsx'))
export const RecommendationDetails = lazy(() => import('../pages/user/RecommendationDetailsPage.jsx'))
export const Compare = lazy(() => import('../pages/user/ComparePage.jsx'))
export const SavedFaculties = lazy(() => import('../pages/user/SavedFacultiesPage.jsx'))
export const Advisors = lazy(() => import('../pages/user/AdvisorsPage.jsx'))
export const Chat = lazy(() => import('../pages/user/ChatPage.jsx'))
export const Profile = lazy(() => import('../pages/user/ProfilePage.jsx'))

export const AdminDashboard = lazy(() => import('../pages/admin/DashboardPage.jsx'))
export const AdminUniversities = lazy(() => import('../pages/admin/UniversitiesPage.jsx'))
export const AdminDepartments = lazy(() => import('../pages/admin/DepartmentsPage.jsx'))
export const AdminFaculties = lazy(() => import('../pages/admin/FacultiesPage.jsx'))
export const AdminCareerPaths = lazy(() => import('../pages/admin/CareerPathsPage.jsx'))
export const AdminQuestions = lazy(() => import('../pages/admin/QuestionsPage.jsx'))
export const AdminReports = lazy(() => import('../pages/admin/ReportsPage.jsx'))
export const AdminAdvisors = lazy(() => import('../pages/admin/AdvisorsPage.jsx'))
export const AdminUsers = lazy(() => import('../pages/admin/UsersPage.jsx'))
export const AdminAccount = lazy(() => import('../pages/admin/AccountPage.jsx'))

const auth = (name) => lazy(() => import('../pages/auth/AuthPages.jsx').then((module) => ({ default: module[name] })))

export const UserLogin = auth('UserLoginPage')
export const UserRegister = auth('UserRegisterPage')
export const UserVerifyEmail = auth('UserVerifyEmailPage')
export const UserForgotPassword = auth('UserForgotPasswordPage')
export const UserResetPassword = auth('UserResetPasswordPage')
export const AdminLogin = auth('AdminLoginPage')
export const AdminVerifyEmail = auth('AdminVerifyEmailPage')
export const AdminForgotPassword = auth('AdminForgotPasswordPage')
export const AdminResetPassword = auth('AdminResetPasswordPage')
