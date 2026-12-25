import { createSlice } from '@reduxjs/toolkit'
import { adminAuthApi } from '../../services/api/admin/authApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'
import { setSessionHint } from '../../utils/sessionHint.js'
import { adminLogin, adminLogout, adminSessionExpired } from './adminAuthSlice.js'

export const getAdminProfile = createApiThunk(
  'adminProfile/get',
  async (_, { signal }) => {
    const result = await adminAuthApi.profile({ signal })
    setSessionHint('admin', true)
    return result
  },
  { condition: (_, { getState }) => getState().adminProfile.profileStatus !== 'loading' },
)

export const adminChangePassword = createApiThunk('adminProfile/changePassword', (body) =>
  adminAuthApi.changePassword(body),
)

const initialState = {
  profile: null,
  profileStatus: 'idle',
  // unknown | checking | authenticated | anonymous | error
  sessionStatus: 'unknown',
  sessionNotice: null,
  signedOutByUser: false,
  error: null,
  notice: null,
  changePasswordStatus: 'idle',
}

const signedOut = (notice = null) => ({ ...initialState, sessionStatus: 'anonymous', sessionNotice: notice })

const adminProfileSlice = createSlice({
  name: 'adminProfile',
  initialState,
  reducers: {
    clearAdminProfileFeedback(state) {
      state.error = null
      state.notice = null
      state.changePasswordStatus = 'idle'
    },
  },
  extraReducers(builder) {
    builder
      .addCase(getAdminProfile.pending, (state) => {
        state.profileStatus = 'loading'
        if (state.sessionStatus !== 'authenticated') state.sessionStatus = 'checking'
        state.error = null
      })
      .addCase(getAdminProfile.fulfilled, (state, action) => {
        state.profileStatus = 'succeeded'
        state.sessionStatus = 'authenticated'
        state.sessionNotice = null
        state.profile = action.payload.admin
      })
      .addCase(getAdminProfile.rejected, (state, action) => {
        if (action.meta.condition) return
        const status = action.payload?.status
        state.profileStatus = 'failed'
        state.error = action.payload
        if (status === 401 || status === 403) {
          state.sessionStatus = 'anonymous'
          state.sessionNotice = status === 403 ? action.payload.message : state.sessionNotice
          setSessionHint('admin', false)
        } else {
          state.sessionStatus = 'error'
        }
      })
      .addCase(adminChangePassword.pending, (state) => {
        state.changePasswordStatus = 'loading'
        state.error = null
        state.notice = null
      })
      .addCase(adminChangePassword.fulfilled, (state, action) => {
        state.changePasswordStatus = 'succeeded'
        state.notice = action.payload.message
      })
      .addCase(adminChangePassword.rejected, (state, action) => {
        state.changePasswordStatus = 'failed'
        state.error = action.payload
      })
      .addCase(adminLogin.fulfilled, () => initialState)
      .addCase(adminLogout.fulfilled, () => ({ ...signedOut('You have signed out.'), signedOutByUser: true }))
      .addCase(adminSessionExpired, (state) => {
        setSessionHint('admin', false)
        const wasSignedIn = state.sessionStatus === 'authenticated'
        return signedOut(wasSignedIn ? 'Your admin session ended. Please sign in again.' : state.sessionNotice)
      })
  },
})

export const { clearAdminProfileFeedback } = adminProfileSlice.actions
export default adminProfileSlice.reducer
