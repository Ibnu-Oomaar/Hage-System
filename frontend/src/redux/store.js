import { combineReducers, configureStore } from '@reduxjs/toolkit'

import adminAdvisorsReducer from './admin/advisorManagementSlice.js'
import adminAuthReducer, { adminLogout, adminSessionExpired } from './admin/adminAuthSlice.js'
import adminCareerPathsReducer from './admin/careerPathSlice.js'
import adminDashboardReducer from './admin/adminDashboardSlice.js'
import adminDepartmentsReducer from './admin/departmentSlice.js'
import adminFacultiesReducer from './admin/facultySlice.js'
import adminProfileReducer from './admin/adminProfileSlice.js'
import adminQuestionsReducer from './admin/assessmentQuestionSlice.js'
import adminReportsReducer from './admin/reportSlice.js'
import adminUniversitiesReducer from './admin/universitySlice.js'
import adminUsersReducer from './admin/userManagementSlice.js'

import notificationReducer from './shared/notificationSlice.js'
import themeReducer from './shared/themeSlice.js'

import advisorReducer from './user/advisorSlice.js'
import assessmentReducer from './user/assessmentSlice.js'
import chatReducer from './user/chatSlice.js'
import comparisonReducer from './user/facultyComparisonSlice.js'
import departmentReducer from './user/departmentSlice.js'
import facultyReducer from './user/facultySlice.js'
import guidanceReducer from './user/guidanceSlice.js'
import recommendationReducer from './user/recommendationSlice.js'
import savedFacultyReducer from './user/savedFacultySlice.js'
import universityReducer from './user/universitySlice.js'
import userAuthReducer, { userLogin, userLogout, userSessionExpired, userGoogleLogin } from './user/userAuthSlice.js'
import userDashboardReducer from './user/userDashboardSlice.js'
import userProfileReducer from './user/userProfileSlice.js'

const appReducer = combineReducers({
  theme: themeReducer,
  notifications: notificationReducer,

  userAuth: userAuthReducer,
  userProfile: userProfileReducer,
  userDashboard: userDashboardReducer,
  university: universityReducer,
  department: departmentReducer,
  faculty: facultyReducer,
  assessment: assessmentReducer,
  recommendation: recommendationReducer,
  savedFaculty: savedFacultyReducer,
  comparison: comparisonReducer,
  advisor: advisorReducer,
  chat: chatReducer,
  guidance: guidanceReducer,

  adminAuth: adminAuthReducer,
  adminProfile: adminProfileReducer,
  adminDashboard: adminDashboardReducer,
  adminUniversities: adminUniversitiesReducer,
  adminDepartments: adminDepartmentsReducer,
  adminFaculties: adminFacultiesReducer,
  adminCareerPaths: adminCareerPathsReducer,
  adminQuestions: adminQuestionsReducer,
  adminReports: adminReportsReducer,
  adminAdvisors: adminAdvisorsReducer,
  adminUsers: adminUsersReducer,
})

/* Private data must not survive into the next account on a shared computer. */
const STUDENT_DATA = [
  'userDashboard',
  'assessment',
  'recommendation',
  'savedFaculty',
  'comparison',
  'chat',
  'guidance',
]
const ADMIN_DATA = [
  'adminDashboard',
  'adminUniversities',
  'adminDepartments',
  'adminFaculties',
  'adminCareerPaths',
  'adminQuestions',
  'adminReports',
  'adminAdvisors',
  'adminUsers',
]

const clearsStudent = [userLogin.fulfilled, userGoogleLogin.fulfilled, userLogout.fulfilled, userSessionExpired]
const clearsAdmin = [adminLogout.fulfilled, adminSessionExpired]

function without(state, keys) {
  const next = { ...state }
  for (const key of keys) delete next[key]
  return next
}

function rootReducer(state, action) {
  let next = state
  if (next && clearsStudent.some((creator) => creator.match(action))) next = without(next, STUDENT_DATA)
  if (next && clearsAdmin.some((creator) => creator.match(action))) next = without(next, ADMIN_DATA)
  return appReducer(next, action)
}

export const store = configureStore({ reducer: rootReducer })
