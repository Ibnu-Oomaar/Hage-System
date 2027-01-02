import { createSlice } from '@reduxjs/toolkit'
import { recommendationApi } from '../../services/api/user/recommendationApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

const CACHE_TTL = 60_000
const requestKey = (value) => JSON.stringify(Object.fromEntries(Object.entries(value || {}).sort(([left], [right]) => left.localeCompare(right))))

export const fetchRecommendations = createApiThunk('recommendation/list', (params) => recommendationApi.list(params), {
  condition: (params, { getState }) => {
    const { listStatus, listKey, listUpdatedAt = 0 } = getState().recommendation
    const key = requestKey(params)
    return !(listKey === key && listStatus === 'loading')
      && !(listKey === key && listStatus === 'succeeded' && Date.now() - listUpdatedAt < CACHE_TTL)
  },
})
export const fetchRecommendation = createApiThunk('recommendation/get', (id) => recommendationApi.get(id), {
  condition: (id, { getState }) => {
    const state = getState().recommendation
    return !(state.currentId === id && state.currentStatus === 'loading')
      && !(state.currentId === id && state.currentStatus === 'succeeded' && Date.now() - state.currentUpdatedAt < CACHE_TTL)
  },
})
export const generateRecommendation = createApiThunk(
  'recommendation/generate',
  (assessmentResultId) => recommendationApi.createFromAssessment(assessmentResultId),
)
export const selectRecommendationUniversity = createApiThunk(
  'recommendation/selectUniversity',
  ({ id, facultyId }) => recommendationApi.selectUniversity(id, facultyId),
)
export const setRecommendationStatus = createApiThunk('recommendation/status', ({ id, status }) =>
  recommendationApi.setStatus(id, status),
)

const initialState = {
  items: [],
  pagination: { page: 1, totalPages: 0, total: 0 },
  listStatus: 'idle',
  listError: null,
  listKey: null,
  listUpdatedAt: 0,
  listRequestId: null,
  current: null,
  currentId: null,
  currentUpdatedAt: 0,
  currentRequestId: null,
  currentStatus: 'idle',
  currentError: null,
  selectionStatus: 'idle',
  generationStatus: 'idle',
}

const recommendationSlice = createSlice({
  name: 'recommendation',
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchRecommendations.pending, (state, action) => {
        state.listKey = requestKey(action.meta.arg)
        state.listRequestId = action.meta.requestId
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
        state.listUpdatedAt = Date.now()
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(fetchRecommendation.pending, (state, action) => {
        state.currentId = action.meta.arg
        state.currentRequestId = action.meta.requestId
        state.currentUpdatedAt = 0
        state.current = null
        state.currentStatus = 'loading'
        state.currentError = null
      })
      .addCase(fetchRecommendation.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.current = action.payload
        state.currentStatus = 'succeeded'
        state.currentUpdatedAt = Date.now()
      })
      .addCase(fetchRecommendation.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.currentStatus = 'failed'
        state.currentError = action.payload
      })
      .addCase(generateRecommendation.pending, (state) => {
        state.generationStatus = 'loading'
      })
      .addCase(generateRecommendation.fulfilled, (state, action) => {
        state.generationStatus = 'succeeded'
        state.current = action.payload
        state.currentStatus = 'succeeded'
        state.currentId = action.payload._id
        state.currentUpdatedAt = Date.now()
        state.items = [action.payload, ...state.items.filter((item) => item._id !== action.payload._id)]
        state.pagination.total += 1
        state.listUpdatedAt = 0
      })
      .addCase(generateRecommendation.rejected, (state) => {
        state.generationStatus = 'failed'
      })
      .addCase(selectRecommendationUniversity.pending, (state) => {
        state.selectionStatus = 'loading'
      })
      .addCase(selectRecommendationUniversity.fulfilled, (state, action) => {
        state.selectionStatus = 'succeeded'
        if (state.current?._id === action.payload._id) state.current = action.payload
        const item = state.items.find((entry) => entry._id === action.payload._id)
        if (item) Object.assign(item, action.payload)
      })
      .addCase(selectRecommendationUniversity.rejected, (state) => {
        state.selectionStatus = 'failed'
      })
      // The status response is not populated, so only the status is copied over.
      .addCase(setRecommendationStatus.fulfilled, (state, action) => {
        if (state.current?._id === action.meta.arg.id) state.current.status = action.payload.status
        const item = state.items.find((entry) => entry._id === action.meta.arg.id)
        if (item) item.status = action.payload.status
      })
  },
})

export default recommendationSlice.reducer
//changed 