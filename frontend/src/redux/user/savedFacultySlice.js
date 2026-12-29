import { createSlice } from '@reduxjs/toolkit'
import { recommendationApi } from '../../services/api/user/recommendationApi.js'
import { savedFacultyApi } from '../../services/api/user/savedFacultyApi.js'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'
import { idOf } from '../../utils/format.js'

const CACHE_TTL = 60_000
const requestKey = (value) => JSON.stringify(Object.fromEntries(Object.entries(value || {}).sort(([left], [right]) => left.localeCompare(right))))

export const fetchSavedFaculties = createApiThunk('savedFaculty/list', (params) => savedFacultyApi.list(params), {
  condition: (params, { getState }) => {
    const { listStatus, listKey, listUpdatedAt = 0 } = getState().savedFaculty
    const key = requestKey(params)
    return !(listKey === key && listStatus === 'loading')
      && !(listKey === key && listStatus === 'succeeded' && Date.now() - listUpdatedAt < CACHE_TTL)
  },
})

export const fetchSavedIds = createApiThunk(
  'savedFaculty/ids',
  async () => {
    const { items } = await savedFacultyApi.list({ limit: 100 })
    return items.map((item) => idOf(item.faculty)).filter(Boolean)
  },
  { condition: (_, { getState }) => getState().savedFaculty.idsStatus === 'idle' },
)

/*
 * Without a public faculty endpoint, a student can still open a faculty they
 * saved or were recommended, because those responses include its details.
 */
export const fetchKnownFaculty = createApiThunk('savedFaculty/known', async (facultyId) => {
  try {
    const saved = await savedFacultyApi.get(facultyId)
    if (saved?.faculty) return saved.faculty
  } catch (error) {
    if (error.response?.status !== 404 && error.response?.status !== 400) throw error
  }
  const { items } = await recommendationApi.list({ limit: 20 })
  const match = items
    .flatMap((entry) => entry.recommendedFaculties)
    .find((item) => idOf(item.faculty) === facultyId)
  return match?.faculty ?? null
})

const notPending = {
  condition: (facultyId, { getState }) => !getState().savedFaculty.pending[facultyId],
}

export const saveFaculty = createApiThunk(
  'savedFaculty/save',
  async (facultyId) => {
    try {
      return await savedFacultyApi.save(facultyId)
    } catch (error) {
      // 409 means it is already saved, which is the state the student asked for.
      if (error.response?.status === 409) return error.response.data
      throw error
    }
  },
  notPending,
)

export const removeSavedFaculty = createApiThunk(
  'savedFaculty/remove',
  (facultyId) => savedFacultyApi.remove(facultyId),
  notPending,
)

const initialState = {
  items: [],
  pagination: { page: 1, totalPages: 0, total: 0 },
  listStatus: 'idle',
  listError: null,
  listKey: null,
  listUpdatedAt: 0,
  listRequestId: null,
  ids: {},
  idsStatus: 'idle',
  pending: {},
  known: { id: null, faculty: null, status: 'idle', error: null },
}

const savedFacultySlice = createSlice({
  name: 'savedFaculty',
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchSavedFaculties.pending, (state, action) => {
        state.listKey = requestKey(action.meta.arg)
        state.listRequestId = action.meta.requestId
        state.listStatus = 'loading'
        state.listError = null
      })
      .addCase(fetchSavedFaculties.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = action.payload.pagination
        state.listUpdatedAt = Date.now()
        for (const item of action.payload.items) {
          const id = idOf(item.faculty)
          if (id) state.ids[id] = true
        }
      })
      .addCase(fetchSavedFaculties.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return
        state.listStatus = 'failed'
        state.listError = action.payload
      })
      .addCase(fetchSavedIds.pending, (state) => {
        state.idsStatus = 'loading'
      })
      .addCase(fetchSavedIds.fulfilled, (state, action) => {
        state.idsStatus = 'succeeded'
        for (const id of action.payload) state.ids[id] = true
      })
      .addCase(fetchSavedIds.rejected, (state) => {
        state.idsStatus = 'idle'
      })
      .addCase(fetchKnownFaculty.pending, (state, action) => {
        state.known = { id: action.meta.arg, faculty: null, status: 'loading', error: null }
      })
      .addCase(fetchKnownFaculty.fulfilled, (state, action) => {
        if (state.known.id !== action.meta.arg) return
        state.known.faculty = action.payload
        state.known.status = 'succeeded'
      })
      .addCase(fetchKnownFaculty.rejected, (state, action) => {
        if (state.known.id !== action.meta.arg) return
        state.known.status = 'failed'
        state.known.error = action.payload
      })
      .addCase(saveFaculty.pending, (state, action) => {
        state.pending[action.meta.arg] = true
      })
      .addCase(saveFaculty.fulfilled, (state, action) => {
        delete state.pending[action.meta.arg]
        state.ids[action.meta.arg] = true
        state.listUpdatedAt = 0
      })
      .addCase(saveFaculty.rejected, (state, action) => {
        delete state.pending[action.meta.arg]
      })
      .addCase(removeSavedFaculty.pending, (state, action) => {
        state.pending[action.meta.arg] = true
      })
      .addCase(removeSavedFaculty.fulfilled, (state, action) => {
        delete state.pending[action.meta.arg]
        delete state.ids[action.meta.arg]
        state.items = state.items.filter((item) => idOf(item.faculty) !== action.meta.arg)
        state.listUpdatedAt = 0
      })
      .addCase(removeSavedFaculty.rejected, (state, action) => {
        delete state.pending[action.meta.arg]
      })
  },
})

export default savedFacultySlice.reducer
