import {configureStore} from '@reduxjs/toolkit'
import adminAdvisorsReducer from './admin/advisorManagementSlice.js'
import adminDashboardReducer from './admin/adminDashboardSlice.js'
import adminAuthReducer from './admin/adminAuthSlice.js'
import adminCareerPathsReducer from './admin/careerPathSlice.js'
import adminDepartmentsReducer from './admin/departmentSlice.js'
import adminFacultiesReducer from './admin/facultySlice.js'
import adminProfileReducer from './admin/adminProfileSlice.js'
import adminQuestionsReducer from './admin/assessmentQuestionSlice.js'
import adminUniversitiesReducer from './admin/universitySlice.js'
import adminUsersReducer from './admin/userManagementSlice.js'
import notificationsReducer from './shared/notificationSlice.js'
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
import userAuthReducer from './user/userAuthSlice.js'
import userDashboardReducer from './user/userDashboardSlice.js'
import userProfileReducer from './user/userProfileSlice.js'

export const store = configureStore({
  reducer: {
    adminAdvisors: adminAdvisorsReducer,
    adminCareerPaths: adminCareerPathsReducer,
    adminDashboard: adminDashboardReducer,
    adminDepartments: adminDepartmentsReducer,
    adminFaculties: adminFacultiesReducer,
    adminQuestions: adminQuestionsReducer,
    adminUniversities: adminUniversitiesReducer,
    adminUsers: adminUsersReducer,
    advisor: advisorReducer,
    assessment: assessmentReducer,
    chat: chatReducer,
    comparison: comparisonReducer,
    department: departmentReducer,
    faculty: facultyReducer,
    guidance: guidanceReducer,
    notifications: notificationsReducer,
    recommendation: recommendationReducer,
    savedFaculty: savedFacultyReducer,
    theme: themeReducer,
    university: universityReducer,
    userAuth: userAuthReducer,
    userDashboard: userDashboardReducer,
    userProfile: userProfileReducer,
    adminAuth: adminAuthReducer,
    adminProfile: adminProfileReducer,
  },
})
