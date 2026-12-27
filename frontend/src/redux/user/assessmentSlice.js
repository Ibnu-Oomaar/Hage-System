import { createSlice } from '@reduxjs/toolkit'
import { assessmentApi } from '../../services/api/user/assessmentApi.js'
import { fetchAssessmentQuestions } from '../../services/api/user/catalogApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const fetchAssessments = createApiThunk('assessment/list', (params) => assessmentApi.list(params))
export const fetchAssessment = createApiThunk('assessment/get', ({ slug, resultSlug }) => assessmentApi.get(slug, resultSlug))
export const fetchQuestions = createApiThunk('assessment/questions', () => fetchAssessmentQuestions())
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
  current: null,
  currentAssessment: null,
  currentRouteKey: null,
  currentRequestId: null,
  currentStatus: 'idle',
  currentError: null,
  questions: [],
  questionsStatus: 'idle',
  questionsError: null,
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
      .addCase(fetchAssessments.pending, (state) => {
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchAssessments.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
      })
      .addCase(fetchAssessments.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(fetchAssessment.pending, (state, action) => {
        state.current = null
        state.currentAssessment = null
        state.currentRouteKey = `${action.meta.arg.slug}/${action.meta.arg.resultSlug || ''}`
        state.currentRequestId = action.meta.requestId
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
      })
      .addCase(startAssessment.rejected, (state) => {
        state.startStatus = 'idle'
      })
      .addCase(saveProgress.pending, (state) => {
        state.saveStatus = 'loading'
      })
      .addCase(saveProgress.fulfilled, (state) => {
        state.saveStatus = 'idle'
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
      })
      .addCase(submitAssessment.rejected, (state, action) => {
        state.submitStatus = 'failed'
        state.submitError = action.payload
      })
      .addCase(deleteAssessment.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item._id !== action.meta.arg)
        state.pagination.total = Math.max(0, state.pagination.total - 1)
      })
      .addCase(reanalyzeAssessment.pending, (state) => {
        state.reanalysisStatus = 'loading'
        state.reanalysisError = null
      })
      .addCase(reanalyzeAssessment.fulfilled, (state, action) => {
        state.reanalysisStatus = 'succeeded'
        if (state.current?._id === action.meta.arg) state.current = action.payload
      })
      .addCase(reanalyzeAssessment.rejected, (state, action) => {
        state.reanalysisStatus = 'failed'
        state.reanalysisError = action.payload
      })
  },
})

export default assessmentSlice.reducer
