import { createAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { userAuthApi } from '../../services/api/user/authApi.js'
import { toApiError } from '../../services/helpers/apiError.js'
import { setSessionHint } from '../../utils/sessionHint.js'

/** Dispatched when a protected student request answers 401. */
export const userSessionExpired = createAction('userAuth/sessionExpired')

function cooldownFrom(error, useVerificationCooldown) {
  if (error.remainingSeconds > 0) return Date.now() + error.remainingSeconds * 1000
  if (useVerificationCooldown && error.status === 429) return Date.now() + 60_000
  return null
}

const authThunk = (type, request, { verificationCooldown = false, onSuccess } = {}) =>
  createAsyncThunk(type, async (body, { rejectWithValue, signal }) => {
    try {
      const result = await request(body, { signal })
      onSuccess?.()
      return verificationCooldown ? { ...result, cooldownUntil: Date.now() + 60_000 } : result
    } catch (error) {
      const apiError = toApiError(error)
      return rejectWithValue({ ...apiError, cooldownUntil: cooldownFrom(apiError, verificationCooldown) })
    }
  })

const signedIn = () => setSessionHint('user', true)

export const userRegister = authThunk('userAuth/register', userAuthApi.register, { verificationCooldown: true })
export const userVerifyEmail = authThunk('userAuth/verifyEmail', userAuthApi.verifyEmail)
export const userResendVerificationCode = authThunk('userAuth/resendVerification', userAuthApi.resendVerification, {
  verificationCooldown: true,
})
export const userLogin = authThunk('userAuth/login', userAuthApi.login, { onSuccess: signedIn })
export const userGoogleLogin = authThunk('userAuth/googleLogin', userAuthApi.googleLogin, { onSuccess: signedIn })
export const userForgotPassword = authThunk('userAuth/forgotPassword', userAuthApi.forgotPassword)
export const userVerifyResetCode = authThunk('userAuth/verifyResetCode', userAuthApi.verifyResetCode)
export const userResetPassword = authThunk('userAuth/resetPassword', userAuthApi.resetPassword)
export const userLogout = authThunk('userAuth/logout', (_, options) => userAuthApi.logout({}, options), {
  onSuccess: () => setSessionHint('user', false),
})

const initialState = {
  resetToken: null,
  verificationCooldownUntil: null,
  requests: {},
  error: null,
  notice: null,
}

const userAuthSlice = createSlice({
  name: 'userAuth',
  initialState,
  reducers: {
    clearUserAuthError(state) {
      state.error = null
    },
    clearUserAuthFeedback(state) {
      state.error = null
      state.notice = null
    },
    clearUserResetToken(state) {
      state.resetToken = null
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

    addRequest(userRegister, 'userRegister', setCooldown)
    addRequest(userVerifyEmail, 'userVerifyEmail')
    addRequest(userResendVerificationCode, 'userResendVerificationCode', setCooldown, setCooldown)
    addRequest(userLogin, 'userLogin')
    addRequest(userGoogleLogin, 'userGoogleLogin')
    addRequest(userLogout, 'userLogout', (state) => {
      state.resetToken = null
      state.verificationCooldownUntil = null
    })
    addRequest(userForgotPassword, 'userForgotPassword')
    addRequest(userVerifyResetCode, 'userVerifyResetCode', (state, action) => {
      state.resetToken = action.payload?.resetToken || null
    })
    addRequest(userResetPassword, 'userResetPassword', (state) => {
      state.resetToken = null
    })
  },
})

export const { clearUserAuthError, clearUserAuthFeedback, clearUserResetToken } = userAuthSlice.actions
export default userAuthSlice.reducer
