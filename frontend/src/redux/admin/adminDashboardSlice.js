import { createSlice } from '@reduxjs/toolkit'
import { fetchDashboard } from '../../services/api/admin/dashboardApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const fetchAdminDashboard = createApiThunk('adminDashboard/fetch', () => fetchDashboard(), {
  condition: (_, { getState }) => getState().adminDashboard.status !== 'loading',
})

const adminDashboardSlice = createSlice({
  name: 'adminDashboard',
  initialState: { status: 'idle', data: null, error: null },
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.data = action.payload
      })
      .addCase(fetchAdminDashboard.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
  },
})

export default adminDashboardSlice.reducer
