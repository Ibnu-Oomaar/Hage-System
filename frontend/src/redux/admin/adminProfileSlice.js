import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { adminLogout } from './adminAuthSlice.js'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4040').replace(/\/+$/, '')

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/api/admin/auth${path}`, {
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

function apiError(error) {
  if (error?.status) return { ...error.details, message: error.message, status: error.status }
  return {
    message: error?.name === 'TypeError'
      ? 'Could not reach HAGE. Check the API URL and make sure the backend is running.'
      : error?.message || 'The request could not be completed.',
  }
}

export const getAdminProfile = createAsyncThunk(
  'adminProfile/get',
  async (_, { rejectWithValue, signal }) => {
    try {
      return await request('/profile', { signal })
    } catch (error) {
      return rejectWithValue(apiError(error))
    }
  },
  {
    condition: (_, { getState }) => getState().adminProfile.profileStatus !== 'loading',
  },
)

export const adminChangePassword = createAsyncThunk(
  'adminProfile/changePassword',
  async (body, { rejectWithValue, signal }) => {
    try {
      return await request('/change-password', { method: 'PATCH', body, signal })
    } catch (error) {
      return rejectWithValue(apiError(error))
    }
  },
)

const initialState = {
  profile: null,
  profileStatus: 'idle',
  error: null,
  notice: null,
  changePasswordStatus: 'idle',
}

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
        state.error = null
      })
      .addCase(getAdminProfile.fulfilled, (state, action) => {
        state.profileStatus = 'succeeded'
        state.profile = action.payload.admin
        state.error = null
      })
      .addCase(getAdminProfile.rejected, (state, action) => {
        if (action.meta.condition) return
        state.profileStatus = 'failed'
        state.error = action.payload || { message: 'Could not load the admin profile.' }
      })
      .addCase(adminChangePassword.pending, (state) => {
        state.changePasswordStatus = 'loading'
        state.error = null
        state.notice = null
      })
      .addCase(adminChangePassword.fulfilled, (state, action) => {
        state.changePasswordStatus = 'succeeded'
        state.notice = action.payload.message
        state.error = null
      })
      .addCase(adminChangePassword.rejected, (state, action) => {
        state.changePasswordStatus = 'failed'
        state.error = action.payload || { message: 'Could not change the admin password.' }
      })
      .addCase(adminLogout.fulfilled, (state) => {
        state.profile = null
        state.profileStatus = 'idle'
        state.error = null
        state.notice = null
      })
  },
})

export const { clearAdminProfileFeedback } = adminProfileSlice.actions
export default adminProfileSlice.reducer
