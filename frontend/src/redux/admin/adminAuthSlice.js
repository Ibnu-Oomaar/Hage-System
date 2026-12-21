import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4040').replace(/\/+$/, '')
const ADMIN_AUTH_URL = `${API_BASE_URL}/api/admin/auth`

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${ADMIN_AUTH_URL}${path}`, {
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
    return {
      ...error.details,
      message: error.message,
      status: error.status,
      cooldownUntil: useVerificationCooldown && error.status === 429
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

const post = (path) => (body, { rejectWithValue, signal }) =>
  request(path, { method: 'POST', body, signal }).catch((error) => rejectWithValue(apiError(error)))

export const adminLogin = createAsyncThunk('adminAuth/login', post('/login'))
export const adminForgotPassword = createAsyncThunk('adminAuth/forgotPassword', post('/forgot-password'))
export const adminResetPassword = createAsyncThunk('adminAuth/resetPassword', post('/reset-password'))
export const adminVerifyEmail = createAsyncThunk('adminAuth/verifyEmail', post('/verify-email'))
export const adminResendVerification = createAsyncThunk(
  'adminAuth/resendVerification',
  async (body, { rejectWithValue, signal }) => {
    try {
      const result = await request('/resend-verification', { method: 'POST', body, signal })
      return { ...result, cooldownUntil: Date.now() + 60_000 }
    } catch (error) {
      return rejectWithValue(apiError(error, true))
    }
  },
)

export const adminLogout = createAsyncThunk('adminAuth/logout', async (_, { rejectWithValue, signal }) => {
  try {
    return await request('/logout', { method: 'POST', signal })
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

const initialState = {
  isAuthenticated: false,
  verificationCooldownUntil: null,
  requests: {},
  error: null,
  notice: null,
}

const adminAuthSlice = createSlice({
  name: 'adminAuth',
  initialState,
  reducers: {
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

    addRequest(adminLogin, 'adminLogin', (state) => {
      state.isAuthenticated = true
    })
    addRequest(adminLogout, 'adminLogout', (state) => {
      state.isAuthenticated = false
      state.verificationCooldownUntil = null
    })
    addRequest(adminForgotPassword, 'adminForgotPassword')
    addRequest(adminResetPassword, 'adminResetPassword')
    addRequest(adminVerifyEmail, 'adminVerifyEmail')
    addRequest(
      adminResendVerification,
      'adminResendVerification',
      (state, action) => {
        state.verificationCooldownUntil = action.payload?.cooldownUntil || null
      },
      (state, action) => {
        state.verificationCooldownUntil = action.payload?.cooldownUntil || null
      },
    )
  },
})

export const { clearAdminAuthFeedback } = adminAuthSlice.actions
export default adminAuthSlice.reducer
