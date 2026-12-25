import { createAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { adminAuthApi } from '../../services/api/admin/authApi.js'
import { toApiError } from '../../services/helpers/apiError.js'
import { setSessionHint } from '../../utils/sessionHint.js'

/** Dispatched when a protected admin request answers 401. */
export const adminSessionExpired = createAction('adminAuth/sessionExpired')

const authThunk = (type, request, onSuccess) =>
  createAsyncThunk(type, async (body, { rejectWithValue, signal }) => {
    try {
      const result = await request(body, { signal })
      onSuccess?.()
      return result
    } catch (error) {
      return rejectWithValue(toApiError(error))
    }
  })

export const adminLogin = authThunk('adminAuth/login', adminAuthApi.login, () => setSessionHint('admin', true))
export const adminForgotPassword = authThunk('adminAuth/forgotPassword', adminAuthApi.forgotPassword)
export const adminResetPassword = authThunk('adminAuth/resetPassword', adminAuthApi.resetPassword)
export const adminVerifyEmail = authThunk('adminAuth/verifyEmail', adminAuthApi.verifyEmail)
export const adminLogout = authThunk(
  'adminAuth/logout',
  (_, options) => adminAuthApi.logout({}, options),
  () => setSessionHint('admin', false),
)
export const adminResendVerification = createAsyncThunk(
  'adminAuth/resendVerification',
  async (body, { rejectWithValue, signal }) => {
    try {
      const result = await adminAuthApi.resendVerification(body, { signal })
      return { ...result, cooldownUntil: Date.now() + 60_000 }
    } catch (error) {
      const apiError = toApiError(error)
      return rejectWithValue({ ...apiError, cooldownUntil: apiError.status === 429 ? Date.now() + 60_000 : null })
    }
  },
)

const initialState = {
  verificationCooldownUntil: null,
  requests: {},
  error: null,
  notice: null,
}

const adminAuthSlice = createSlice({
  name: 'adminAuth',
  initialState,
  reducers: {
    clearAdminAuthError(state) {
      state.error = null
    },
    clearAdminAuthFeedback(state) {
      state.error = null
      state.notice = null
    },
  },
  extraReducers(builder) {
    const addRequest = (thunk, name, onFulfilled, onRejected) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.requests[name] = 'pending'
          state.error = null
          state.notice = null
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.requests[name] = 'succeeded'
          state.error = null
          state.notice = action.payload?.message || null
          onFulfilled?.(state, action)
        })
        .addCase(thunk.rejected, (state, action) => {
          state.requests[name] = 'failed'
          state.error = action.payload || { message: 'The request could not be completed.' }
          onRejected?.(state, action)
        })
    }

    const setCooldown = (state, action) => {
      state.verificationCooldownUntil = action.payload?.cooldownUntil || null
    }

    addRequest(adminLogin, 'adminLogin')
    addRequest(adminLogout, 'adminLogout', (state) => {
      state.verificationCooldownUntil = null
    })
    addRequest(adminForgotPassword, 'adminForgotPassword')
    addRequest(adminResetPassword, 'adminResetPassword')
    addRequest(adminVerifyEmail, 'adminVerifyEmail')
    addRequest(adminResendVerification, 'adminResendVerification', setCooldown, setCooldown)
  },
})

export const { clearAdminAuthError, clearAdminAuthFeedback } = adminAuthSlice.actions
export default adminAuthSlice.reducer
