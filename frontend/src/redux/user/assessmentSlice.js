import { createSlice } from '@reduxjs/toolkit'
import { assessmentApi } from '../../services/api/user/assessmentApi.js'
import { fetchAssessmentQuestions } from '../../services/api/user/catalogApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

const CACHE_TTL = 60_000
const requestKey = (value) => JSON.stringify(Object.fromEntries(Object.entries(value || {}).sort(([left], [right]) => left.localeCompare(right))))

export const fetchAssessments = createApiThunk('assessment/list', (params) => assessmentApi.list(params), {
  condition: (params, { getState }) => {
    const { listStatus, listKey, listUpdatedAt = 0 } = getState().assessment
    const key = requestKey(params)
    return !(listKey === key && listStatus === 'loading')
      && !(listKey === key && listStatus === 'succeeded' && Date.now() - listUpdatedAt < CACHE_TTL)
  },
})
export const fetchAssessment = createApiThunk('assessment/get', ({ slug, resultSlug }) => assessmentApi.get(slug, resultSlug), {
  condition: ({ slug, resultSlug }, { getState }) => {
    const state = getState().assessment
    const key = `${slug}/${resultSlug || ''}`
    return !(state.currentRouteKey === key && state.currentStatus === 'loading')
      && !(state.currentRouteKey === key && state.currentStatus === 'succeeded' && Date.now() - state.currentUpdatedAt < CACHE_TTL)
  },
})
export const fetchQuestions = createApiThunk('assessment/questions', () => fetchAssessmentQuestions(), {
  condition: (_, { getState }) => {
    const state = getState().assessment
    return !(state.questionsStatus === 'loading')
      && !(state.questionsStatus === 'succeeded' && Date.now() - state.questionsUpdatedAt < CACHE_TTL)
  },
})
export const startAssessment = createApiThunk('assessment/start', (options) => assessmentApi.create(options), {
  condition: (_, { getState }) => getState().assessment.startStatus !== 'loading',
})
export const deleteAssessment = createApiThunk('assessment/delete', (id) => assessmentApi.remove(id))

export const saveProgress = createApiThunk(
  'assessment/saveProgress',
  ({ id, answers }) => assessmentApi.saveAnswers(id, answers),
  { condition: (_, { getState }) => getState().assessment.saveStatus !== 'loading' },
)

export const submitAssessment = createApiThunk(
  'assessment/submit',
  async ({ id, answers }) => {
    await assessmentApi.saveAnswers(id, answers)
    return assessmentApi.complete(id)
  },
  // Blocks a second submission while the first is still being scored.
  { condition: (_, { getState }) => getState().assessment.submitStatus !== 'loading' },
)
export const reanalyzeAssessment = createApiThunk(
  'assessment/reanalyze',
  (id) => assessmentApi.reanalyze(id),
  { condition: (_, { getState }) => getState().assessment.reanalysisStatus !== 'loading' },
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
  currentAssessment: null,
  currentRouteKey: null,
  currentRequestId: null,
  currentUpdatedAt: 0,
  currentStatus: 'idle',
  currentError: null,
  questions: [],
  questionsStatus: 'idle',
  questionsError: null,
  questionsUpdatedAt: 0,
  startStatus: 'idle',
  saveStatus: 'idle',
  submitStatus: 'idle',
  submitError: null,
  reanalysisStatus: 'idle',
  reanalysisError: null,
}

const assessmentSlice = createSlice({
  name: 'assessment',
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchAssessments.pending, (state, action) => {
        state.listKey = requestKey(action.meta.arg)
        state.listRequestId = action.meta.requestId
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchAssessments.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
        state.listUpdatedAt = Date.now()
      })
      .addCase(fetchAssessments.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(fetchAssessment.pending, (state, action) => {
        state.current = null
        state.currentAssessment = null
        state.currentRouteKey = `${action.meta.arg.slug}/${action.meta.arg.resultSlug || ''}`
        state.currentRequestId = action.meta.requestId
        state.currentUpdatedAt = 0
        state.currentStatus = 'loading'
        state.currentError = null
        state.submitStatus = 'idle'
        state.submitError = null
        state.reanalysisStatus = 'idle'
        state.reanalysisError = null
      })
      .addCase(fetchAssessment.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.current = action.payload.assessmentResult
        state.currentAssessment = action.payload.assessment || action.payload.assessmentResult?.assessment || null
        state.currentStatus = 'succeeded'
        state.currentUpdatedAt = Date.now()
      })
      .addCase(fetchAssessment.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.currentStatus = 'failed'
        state.currentError = action.payload
      })
      .addCase(fetchQuestions.pending, (state) => {
        state.questionsStatus = 'loading'
        state.questionsError = null
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.questionsStatus = 'succeeded'
        state.questions = [...action.payload].sort((a, b) => a.order - b.order)
        state.questionsUpdatedAt = Date.now()
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.questionsStatus = 'failed'
        state.questionsError = action.payload
      })
      .addCase(startAssessment.pending, (state) => {
        state.startStatus = 'loading'
      })
      .addCase(startAssessment.fulfilled, (state) => {
        state.startStatus = 'idle'
        state.listUpdatedAt = 0
      })
      .addCase(startAssessment.rejected, (state) => {
        state.startStatus = 'idle'
      })
      .addCase(saveProgress.pending, (state) => {
        state.saveStatus = 'loading'
      })
      .addCase(saveProgress.fulfilled, (state, action) => {
        state.saveStatus = 'idle'
        if (state.current?._id === action.meta.arg.id) state.currentUpdatedAt = Date.now()
      })
      .addCase(saveProgress.rejected, (state) => {
        state.saveStatus = 'idle'
      })
      .addCase(submitAssessment.pending, (state) => {
        state.submitStatus = 'loading'
        state.submitError = null
      })
      .addCase(submitAssessment.fulfilled, (state, action) => {
        state.submitStatus = 'succeeded'
        state.current = action.payload
        state.currentUpdatedAt = Date.now()
        state.listUpdatedAt = 0
      })
      .addCase(submitAssessment.rejected, (state, action) => {
        state.submitStatus = 'failed'
        state.submitError = action.payload
      })
      .addCase(deleteAssessment.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item._id !== action.meta.arg)
        state.pagination.total = Math.max(0, state.pagination.total - 1)
        state.listUpdatedAt = 0
      })
      .addCase(reanalyzeAssessment.pending, (state) => {
        state.reanalysisStatus = 'loading'
        state.reanalysisError = null
      })
      .addCase(reanalyzeAssessment.fulfilled, (state, action) => {
        state.reanalysisStatus = 'succeeded'
        if (state.current?._id === action.meta.arg) state.current = action.payload
        if (state.current?._id === action.meta.arg) state.currentUpdatedAt = Date.now()
      })
      .addCase(reanalyzeAssessment.rejected, (state, action) => {
        state.reanalysisStatus = 'failed'
        state.reanalysisError = action.payload
      })
  },
})

export default assessmentSlice.reducer
