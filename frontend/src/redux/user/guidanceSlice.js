import { createSlice } from '@reduxjs/toolkit'
import { guidanceApi } from '../../services/api/user/guidanceApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const requestGuidance = createApiThunk(
  'guidance/request',
  ({ kind, profile }) =>
    kind === 'recommend' ? guidanceApi.recommendFaculties(profile) : guidanceApi.analyzeStudent(profile),
  { condition: (_, { getState }) => getState().guidance.status !== 'loading' },
)

const initialState = {
  form: { interests: [], strengths: [], favoriteSubjects: [], goals: [] },
  status: 'idle',
  kind: null,
  text: '',
  facultyCount: null,
  error: null,
}

const guidanceSlice = createSlice({
  name: 'guidance',
  initialState,
  reducers: {
    setGuidanceField(state, action) {
      state.form[action.payload.field] = action.payload.values
    },
  },
  extraReducers(builder) {
    builder
      .addCase(requestGuidance.pending, (state, action) => {
        state.status = 'loading'
        state.kind = action.meta.arg.kind
        state.text = ''
        state.error = null
      })
      .addCase(requestGuidance.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.text = action.payload.recommendations || action.payload.analysis || ''
        state.facultyCount = action.payload.availableFaculties ?? null
      })
      .addCase(requestGuidance.rejected, (state, action) => {
        if (action.meta.condition) return
        state.status = 'failed'
        state.error = action.payload
      })
  },
})

export const { setGuidanceField } = guidanceSlice.actions
export default guidanceSlice.reducer
