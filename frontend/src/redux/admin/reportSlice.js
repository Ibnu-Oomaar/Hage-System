import { createSlice } from '@reduxjs/toolkit'
import { reportApi } from '../../services/api/admin/reportApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

export const fetchReportSummary = createApiThunk('adminReports/fetchSummary', () => reportApi.summary())
export const fetchReports = createApiThunk('adminReports/fetchList', (params) => reportApi.list(params))
export const fetchReport = createApiThunk('adminReports/fetchOne', (id) => reportApi.get(id))
export const generateFullReport = createApiThunk('adminReports/generateFull', (data) => reportApi.generateFull(data))
export const generateModuleReport = createApiThunk('adminReports/generateModule', (data) => reportApi.generateModule(data))
export const generateCustomReport = createApiThunk('adminReports/generateCustom', (data) => reportApi.generateCustom(data))
export const deleteReport = createApiThunk('adminReports/delete', (id) => reportApi.remove(id))

const initialState = {
  summary: null,
  summaryStatus: 'idle',
  summaryError: null,
  items: [],
  pagination: { page: 1, totalPages: 0, total: 0 },
  listStatus: 'idle',
  listError: null,
  listRequestId: null,
  current: null,
  currentStatus: 'idle',
  currentError: null,
  currentRequestId: null,
  generationStatus: 'idle',
  generationError: null,
  deleteStatus: 'idle',
  deleteError: null,
}

const reportSlice = createSlice({
  name: 'adminReports',
  initialState,
  reducers: {
    clearCurrentReport(state) {
      state.current = null
      state.currentStatus = 'idle'
      state.currentError = null
    },
    clearDeleteError(state) {
      state.deleteError = null
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchReportSummary.pending, (state) => {
        state.summaryStatus = 'loading'
        state.summaryError = null
      })
      .addCase(fetchReportSummary.fulfilled, (state, action) => {
        state.summaryStatus = 'succeeded'
        state.summary = action.payload
      })
      .addCase(fetchReportSummary.rejected, (state, action) => {
        state.summaryStatus = 'failed'
        state.summaryError = action.payload
      })
      .addCase(fetchReports.pending, (state, action) => {
        state.listStatus = 'loading'
        state.listError = null
        state.listRequestId = action.meta.requestId
      })
      .addCase(fetchReports.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
      })
      .addCase(fetchReports.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'failed'
        state.listError = action.payload
        state.items = []
      })
      .addCase(fetchReport.pending, (state, action) => {
        state.current = null
        state.currentStatus = 'loading'
        state.currentError = null
        state.currentRequestId = action.meta.requestId
      })
      .addCase(fetchReport.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.current = action.payload
        state.currentStatus = 'succeeded'
      })
      .addCase(fetchReport.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.currentStatus = 'failed'
        state.currentError = action.payload
      })

    for (const thunk of [generateFullReport, generateModuleReport, generateCustomReport]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.generationStatus = 'loading'
          state.generationError = null
        })
        .addCase(thunk.fulfilled, (state) => {
          state.generationStatus = 'succeeded'
        })
        .addCase(thunk.rejected, (state, action) => {
          state.generationStatus = 'failed'
          state.generationError = action.payload
        })
    }

    builder
      .addCase(deleteReport.pending, (state) => {
        state.deleteStatus = 'loading'
        state.deleteError = null
      })
      .addCase(deleteReport.fulfilled, (state) => {
        state.deleteStatus = 'succeeded'
      })
      .addCase(deleteReport.rejected, (state, action) => {
        state.deleteStatus = 'failed'
        state.deleteError = action.payload
      })
  },
})

export const { clearCurrentReport, clearDeleteError } = reportSlice.actions
export default reportSlice.reducer
