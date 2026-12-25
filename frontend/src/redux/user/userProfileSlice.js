import { createSlice } from '@reduxjs/toolkit'
import { userAuthApi } from '../../services/api/user/authApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'
import { setSessionHint } from '../../utils/sessionHint.js'
import { userGoogleLogin, userLogin, userLogout, userSessionExpired } from './userAuthSlice.js'

export const getUserProfile = createApiThunk(
  'userProfile/get',
  async (_, { signal }) => {
    const result = await userAuthApi.profile({ signal })
    setSessionHint('user', true)
    return result
  },
  { condition: (_, { getState }) => getState().userProfile.profileStatus !== 'loading' },
)

export const userChangePassword = createApiThunk('userProfile/changePassword', (body) =>
  userAuthApi.changePassword(body),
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

const userProfileSlice = createSlice({
  name: 'userProfile',
  initialState,
  reducers: {
    clearUserProfileFeedback(state) {
      state.error = null
      state.notice = null
      state.changePasswordStatus = 'idle'
    },
  },
  extraReducers(builder) {
    builder
      .addCase(getUserProfile.pending, (state) => {
        state.profileStatus = 'loading'
        if (state.sessionStatus !== 'authenticated') state.sessionStatus = 'checking'
        state.error = null
      })
      .addCase(getUserProfile.fulfilled, (state, action) => {
        state.profileStatus = 'succeeded'
        state.sessionStatus = 'authenticated'
        state.sessionNotice = null
        state.profile = action.payload.user
      })
      .addCase(getUserProfile.rejected, (state, action) => {
        if (action.meta.condition) return
        const status = action.payload?.status
        state.profileStatus = 'failed'
        state.error = action.payload
        if (status === 401 || status === 403) {
          state.sessionStatus = 'anonymous'
          state.sessionNotice = status === 403 ? action.payload.message : state.sessionNotice
          setSessionHint('user', false)
        } else {
          state.sessionStatus = 'error'
        }
      })
      .addCase(userChangePassword.pending, (state) => {
        state.changePasswordStatus = 'loading'
        state.error = null
        state.notice = null
      })
      .addCase(userChangePassword.fulfilled, (state, action) => {
        state.changePasswordStatus = 'succeeded'
        state.notice = action.payload.message
      })
      .addCase(userChangePassword.rejected, (state, action) => {
        state.changePasswordStatus = 'failed'
        state.error = action.payload
      })
      .addCase(userLogin.fulfilled, () => initialState)
      .addCase(userGoogleLogin.fulfilled, () => initialState)
      .addCase(userLogout.fulfilled, () => ({ ...signedOut('You have signed out.'), signedOutByUser: true }))
      .addCase(userSessionExpired, (state) => {
        setSessionHint('user', false)
        const wasSignedIn = state.sessionStatus === 'authenticated'
        return signedOut(wasSignedIn ? 'Your session ended. Please sign in again.' : state.sessionNotice)
      })
  },
})

export const { clearUserProfileFeedback } = userProfileSlice.actions
export default userProfileSlice.reducer
