import { configureStore } from '@reduxjs/toolkit'
import userAuthReducer from './user/userAuthSlice.js'
import userProfileReducer from './user/userProfileSlice.js'
import adminAuthReducer from './admin/adminAuthSlice.js'
import adminProfileReducer from './admin/adminProfileSlice.js'

export const store = configureStore({
  reducer: {
    userAuth: userAuthReducer,
    userProfile: userProfileReducer,
    adminAuth: adminAuthReducer,
    adminProfile: adminProfileReducer,
  },
})
