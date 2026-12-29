import { createSlice } from '@reduxjs/toolkit'
import { fetchDashboard } from '../../services/api/admin/dashboardApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const fetchAdminDashboard = createApiThunk('adminDashboard/fetch', () => fetchDashboard(), {
  condition: (_, { getState }) => {
    const { status, updatedAt = 0 } = getState().adminDashboard
    return status !== 'loading' && (Date.now() - updatedAt >= 30_000)
  },
})

const adminDashboardSlice = createSlice({
  name: 'adminDashboard',
  initialState: { status: 'idle', data: null, error: null, updatedAt: 0 },
  reducers: {
    invalidateAdminDashboard(state) {
      state.updatedAt = 0
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.data = action.payload
        state.updatedAt = Date.now()
      })
      .addCase(fetchAdminDashboard.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
  },
})

export const { invalidateAdminDashboard } = adminDashboardSlice.actions
export default adminDashboardSlice.reducer
