import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4040').replace(/\/+$/, '')
const USER_AUTH_URL = `${API_BASE_URL}/api/user/auth`

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${USER_AUTH_URL}${path}`, {
    method,
    credentials: 'include',
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok || data?.isSuccess === false) {
    const error = new Error(data?.message || 'The request could not be completed.')
    error.status = response.status
    error.details = data
    throw error
  }
  return data
}

function apiError(error, useVerificationCooldown = false) {
  if (error?.status) {
    const remainingSeconds = error.details?.remainingSeconds
    return {
      ...error.details,
      message: error.message,
      status: error.status,
      cooldownUntil: remainingSeconds > 0
        ? Date.now() + remainingSeconds * 1000
        : useVerificationCooldown && error.status === 429
          ? Date.now() + 60_000
          : null,
    }
  }
  return {
    message: error?.name === 'TypeError'
      ? 'Could not reach HAGE. Check the API URL and make sure the backend is running.'
      : error?.message || 'The request could not be completed.',
  }
}

const post = (path, { verificationCooldown = false } = {}) => async (body, { rejectWithValue, signal }) => {
  try {
    const result = await request(path, { method: 'POST', body, signal })
    return verificationCooldown
      ? { ...result, cooldownUntil: Date.now() + 60_000 }
      : result
  } catch (error) {
    return rejectWithValue(apiError(error, verificationCooldown))
  }
}

export const userRegister = createAsyncThunk(
  'userAuth/register',
  post('/register', { verificationCooldown: true }),
)
export const userVerifyEmail = createAsyncThunk('userAuth/verifyEmail', post('/verify-email'))
export const userResendVerificationCode = createAsyncThunk(
  'userAuth/resendVerification',
  post('/resend-verification-code', { verificationCooldown: true }),
)
export const userLogin = createAsyncThunk('userAuth/login', post('/login'))
export const userGoogleLogin = createAsyncThunk('userAuth/googleLogin', post('/google-login'))
export const userForgotPassword = createAsyncThunk('userAuth/forgotPassword', post('/forgot-password'))
export const userVerifyResetCode = createAsyncThunk('userAuth/verifyResetCode', post('/verify-reset-code'))
export const userResetPassword = createAsyncThunk('userAuth/resetPassword', post('/reset-password'))

export const userLogout = createAsyncThunk('userAuth/logout', async (_, { rejectWithValue, signal }) => {
  try {
    return await request('/logout', { method: 'POST', signal })
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

const initialState = {
  isAuthenticated: false,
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

    addRequest(userRegister, 'userRegister', (state, action) => {
      state.verificationCooldownUntil = action.payload?.cooldownUntil || null
    })
    addRequest(userVerifyEmail, 'userVerifyEmail')
    addRequest(
      userResendVerificationCode,
      'userResendVerificationCode',
      (state, action) => {
        state.verificationCooldownUntil = action.payload?.cooldownUntil || null
      },
      (state, action) => {
        state.verificationCooldownUntil = action.payload?.cooldownUntil || null
      },
    )
    addRequest(userLogin, 'userLogin', (state) => {
      state.isAuthenticated = true
    })
    addRequest(userGoogleLogin, 'userGoogleLogin', (state) => {
      state.isAuthenticated = true
    })
    addRequest(userLogout, 'userLogout', (state) => {
      state.isAuthenticated = false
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

export const { clearUserAuthFeedback, clearUserResetToken } = userAuthSlice.actions
export default userAuthSlice.reducer
