import { createSlice } from '@reduxjs/toolkit'
import { assessmentApi } from '../../services/api/user/assessmentApi.js'
import { chatApi } from '../../services/api/user/chatApi.js'
import { recommendationApi } from '../../services/api/user/recommendationApi.js'
import { savedFacultyApi } from '../../services/api/user/savedFacultyApi.js'
import { toApiError } from '../../services/helpers/apiError.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

const settle = (promise) =>
  promise.then(
    (data) => ({ data, error: null }),
    (error) => ({ data: null, error: toApiError(error) }),
  )

// The activity chart is drawn from the records, so ask for as many as one page allows.
export const loadDashboard = createApiThunk('userDashboard/load', async () => {
  const [assessments, recommendations, saved, conversations] = await Promise.all([
    settle(assessmentApi.list({ limit: 100 })),
    settle(recommendationApi.list({ limit: 100 })),
    settle(savedFacultyApi.list({ limit: 100 })),
    settle(chatApi.list()),
  ])
  return { assessments, recommendations, saved, conversations }
}, {
  condition: (_, { getState }) => {
    const { status, updatedAt = 0 } = getState().userDashboard
    return status !== 'loading' && Date.now() - updatedAt >= 30_000
  },
})

const userDashboardSlice = createSlice({
  name: 'userDashboard',
  initialState: { status: 'idle', sections: null, updatedAt: 0 },
  reducers: {
    invalidateUserDashboard(state) {
      state.updatedAt = 0
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loadDashboard.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(loadDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.sections = action.payload
        state.updatedAt = Date.now()
      })
      .addCase(loadDashboard.rejected, (state) => {
        state.status = 'failed'
      })
  },
})

export const { invalidateUserDashboard } = userDashboardSlice.actions
export default userDashboardSlice.reducer
