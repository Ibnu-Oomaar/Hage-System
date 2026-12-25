import { createSlice } from '@reduxjs/toolkit'
import { guidanceApi } from '../../services/api/user/guidanceApi.js'
import { recommendationApi } from '../../services/api/user/recommendationApi.js'
import { savedFacultyApi } from '../../services/api/user/savedFacultyApi.js'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { facultyCatalogApi } from '../../services/api/user/catalogApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'
import { idOf } from '../../utils/format.js'

export const COMPARE_LIMIT = 4

const COMPARE_REQUESTS = {
  faculties: guidanceApi.compareFaculties,
  departments: guidanceApi.compareDepartments,
  universities: guidanceApi.compareUniversities,
}

/** A faculty document with its populated department and university, flattened. */
export function toComparable(faculty) {
  if (!faculty?._id) return null
  const department = faculty.department && typeof faculty.department === 'object' ? faculty.department : null
  const university = department?.university && typeof department.university === 'object' ? department.university : null
  return {
    id: faculty._id,
    name: faculty.name,
    description: faculty.description || '',
    department: department && {
      id: idOf(department),
      name: department.name,
      description: department.description || '',
    },
    university: university && {
      id: idOf(university),
      name: university.name,
      location: university.location || null,
      ranking: university.ranking || null,
      website: university.website || null,
    },
  }
}

/*
 * Comparison needs record IDs. The faculties a student can pick from are the ones
 * they saved, the ones recommended to them and, when the faculty list is open, the
 * ones they added from it.
 */
export const loadCandidates = createApiThunk('comparison/candidates', async (_, { getState }) => {
  const results = await Promise.allSettled([
    savedFacultyApi.list({ limit: 100 }),
    recommendationApi.list({ limit: 20 }),
  ])
  if (results.every((result) => result.status === 'rejected')) throw results[0].reason

  const saved = results[0].value?.items ?? []
  const recommended = results[1].value?.items ?? []
  const documents = [
    ...saved.map((item) => item.faculty),
    ...recommended.flatMap((entry) => entry.recommendedFaculties.map((item) => item.faculty)),
  ]

  const faculties = new Map()
  for (const document of documents) {
    const next = toComparable(document)
    // Saved records come first and are the most complete, so they win.
    if (next && !faculties.has(next.id)) faculties.set(next.id, next)
  }

  if (isCatalogEnabled('faculties')) {
    const missing = getState().comparison.selected.faculties.filter((id) => !faculties.has(id))
    const added = await Promise.allSettled(missing.map((id) => facultyCatalogApi.get(id)))
    for (const result of added) {
      const next = toComparable(result.value)
      if (next) faculties.set(next.id, next)
    }
  }
  return [...faculties.values()]
})

export const runComparison = createApiThunk(
  'comparison/run',
  ({ mode, ids }) => COMPARE_REQUESTS[mode](ids),
  { condition: ({ mode }, { getState }) => getState().comparison.results[mode]?.status !== 'loading' },
)

const emptySelection = { faculties: [], departments: [], universities: [] }

const initialState = {
  mode: 'faculties',
  selected: emptySelection,
  candidates: [],
  candidatesStatus: 'idle',
  candidatesError: null,
  results: {},
}

const facultyComparisonSlice = createSlice({
  name: 'comparison',
  initialState,
  reducers: {
    setCompareMode(state, action) {
      state.mode = action.payload
    },
    toggleComparison(state, action) {
      const { mode, id } = action.payload
      const list = state.selected[mode]
      if (list.includes(id)) state.selected[mode] = list.filter((entry) => entry !== id)
      else if (list.length < COMPARE_LIMIT) list.push(id)
      else return
      delete state.results[mode]
    },
    clearComparison(state, action) {
      state.selected[action.payload] = []
      delete state.results[action.payload]
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loadCandidates.pending, (state) => {
        state.candidatesStatus = 'loading'
        state.candidatesError = null
      })
      .addCase(loadCandidates.fulfilled, (state, action) => {
        state.candidatesStatus = 'succeeded'
        state.candidates = action.payload
      })
      .addCase(loadCandidates.rejected, (state, action) => {
        state.candidatesStatus = 'failed'
        state.candidatesError = action.payload
      })
      .addCase(runComparison.pending, (state, action) => {
        state.results[action.meta.arg.mode] = { status: 'loading', key: action.meta.arg.ids.join() }
      })
      .addCase(runComparison.fulfilled, (state, action) => {
        const { mode, ids } = action.meta.arg
        if (state.results[mode]?.key !== ids.join()) return
        state.results[mode] = { status: 'succeeded', key: ids.join(), text: action.payload.comparison }
      })
      .addCase(runComparison.rejected, (state, action) => {
        if (action.meta.condition) return
        const { mode, ids } = action.meta.arg
        if (state.results[mode]?.key !== ids.join()) return
        state.results[mode] = { status: 'failed', key: ids.join(), error: action.payload }
      })
  },
})

export const { setCompareMode, toggleComparison, clearComparison } = facultyComparisonSlice.actions
export default facultyComparisonSlice.reducer
