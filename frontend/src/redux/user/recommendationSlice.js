import { createSlice } from '@reduxjs/toolkit'
import { recommendationApi } from '../../services/api/user/recommendationApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const fetchRecommendations = createApiThunk('recommendation/list', (params) => recommendationApi.list(params))
export const fetchRecommendation = createApiThunk('recommendation/get', (id) => recommendationApi.get(id))
export const generateRecommendation = createApiThunk(
  'recommendation/generate',
  (assessmentResultId) => recommendationApi.generate(assessmentResultId),
  { condition: (_, { getState }) => getState().recommendation.generateStatus !== 'loading' },
)
export const setRecommendationStatus = createApiThunk('recommendation/status', ({ id, status }) =>
  recommendationApi.setStatus(id, status),
)
export const deleteRecommendation = createApiThunk('recommendation/delete', (id) => recommendationApi.remove(id))

const initialState = {
  items: [],
  pagination: { page: 1, totalPages: 0, total: 0 },
  listStatus: 'idle',
  listError: null,
  current: null,
  currentStatus: 'idle',
  currentError: null,
  generateStatus: 'idle',
}

const recommendationSlice = createSlice({
  name: 'recommendation',
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchRecommendations.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(fetchRecommendation.pending, (state) => {
        state.current = null
        state.currentStatus = 'loading'
        state.currentError = null
      })
      .addCase(fetchRecommendation.fulfilled, (state, action) => {
        state.current = action.payload
        state.currentStatus = 'succeeded'
      })
      .addCase(fetchRecommendation.rejected, (state, action) => {
        state.currentStatus = 'failed'
        state.currentError = action.payload
      })
      .addCase(generateRecommendation.pending, (state) => {
        state.generateStatus = 'loading'
      })
      .addCase(generateRecommendation.fulfilled, (state) => {
        state.generateStatus = 'idle'
      })
      .addCase(generateRecommendation.rejected, (state) => {
        state.generateStatus = 'idle'
      })
      // The status response is not populated, so only the status is copied over.
      .addCase(setRecommendationStatus.fulfilled, (state, action) => {
        if (state.current?._id === action.meta.arg.id) state.current.status = action.payload.status
        const item = state.items.find((entry) => entry._id === action.meta.arg.id)
        if (item) item.status = action.payload.status
      })
      .addCase(deleteRecommendation.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item._id !== action.meta.arg)
      })
  },
})

export default recommendationSlice.reducer
