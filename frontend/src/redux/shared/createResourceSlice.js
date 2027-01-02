import { createSlice } from '@reduxjs/toolkit'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

const CACHE_TTL = 60_000
const MAX_CACHE_ENTRIES = 30

const EMPTY_LIST = { items: [], pagination: { page: 1, totalPages: 0, total: 0 }, status: 'idle', error: null, hasData: false }
const EMPTY_OPTIONS = { items: [], status: 'idle', error: null, hasData: false }
const EMPTY_RECORD = { record: null, status: 'idle', error: null, hasData: false }

function keyOf(value) {
  if (value == null) return '{}'
  if (typeof value !== 'object') return String(value)
  return JSON.stringify(Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right))))
}

function shouldFetch(cache, key) {
  const entry = cache?.[key]
  if (!entry) return true
  if (entry.isFetching || entry.status === 'loading') return false
  return entry.status === 'failed' || Date.now() - entry.updatedAt >= CACHE_TTL
}

function prune(cache, keepKey) {
  const entries = Object.entries(cache)
    .filter(([key, entry]) => key !== keepKey && !entry.isFetching && entry.status !== 'loading')
    .sort(([, left], [, right]) => left.updatedAt - right.updatedAt)
  while (Object.keys(cache).length > MAX_CACHE_ENTRIES && entries.length) {
    delete cache[entries.shift()[0]]
  }
}

/**
 * A list + detail + mutation slice for one backend resource. List, option and
 * detail responses are cached by their request arguments for one minute.
 */
export function createResourceSlice(name, api) {
  const fetchList = createApiThunk(`${name}/fetchList`, (params) => api.list(params), {
    condition: (params, { getState }) => shouldFetch(getState()[name].listCache, keyOf(params)),
  })
  const fetchOne = createApiThunk(`${name}/fetchOne`, (id) => api.get(id), {
    condition: (id, { getState }) => shouldFetch(getState()[name].recordCache, keyOf(id)),
  })
  // All option records are loaded separately from the paged list.
  const fetchOptions = createApiThunk(`${name}/fetchOptions`, async (params) => {
    const listParams = { limit: 100, ...params }
    const firstPage = await api.list(listParams)
    const totalPages = firstPage.pagination.totalPages
    if (totalPages <= 1) return firstPage.items

    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        api.list({ ...listParams, page: index + 2 }),
      ),
    )
    return firstPage.items.concat(...remainingPages.map((page) => page.items))
  }, {
    condition: (params, { getState }) => shouldFetch(getState()[name].optionsCache, keyOf(params)),
  })
  const notBusy = { condition: (_, { getState }) => getState()[name].mutationStatus !== 'loading' }
  const create = createApiThunk(`${name}/create`, (data) => api.create(data), notBusy)
  const update = createApiThunk(`${name}/update`, ({ id, data }) => api.update(id, data), notBusy)
  const runAction = createApiThunk(
    `${name}/runAction`,
    ({ id, action, data }) => api.actions[action](id, data),
    notBusy,
  )

  const initialState = {
    listCache: {},
    recordCache: {},
    optionsCache: {},
    mutationStatus: 'idle',
    mutationError: null,
  }

  const slice = createSlice({
    name,
    initialState,
    reducers: {
      clearMutation(state) {
        state.mutationStatus = 'idle'
        state.mutationError = null
      },
      clearCurrent(state, action) {
        if (action.payload == null) state.recordCache = {}
        else delete state.recordCache[keyOf(action.payload)]
      },
    },
    extraReducers(builder) {
      builder
        .addCase(fetchList.pending, (state, action) => {
          const key = keyOf(action.meta.arg)
          const previous = state.listCache[key]
          state.listCache[key] = {
            items: previous?.items ?? [],
            pagination: previous?.pagination ?? EMPTY_LIST.pagination,
            hasData: previous?.hasData ?? false,
            updatedAt: previous?.updatedAt ?? 0,
            status: previous?.hasData ? 'succeeded' : 'loading',
            error: null,
            requestId: action.meta.requestId,
            isFetching: true,
          }
        })
        .addCase(fetchList.fulfilled, (state, action) => {
          const entry = state.listCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.status = 'succeeded'
          entry.isFetching = false
          entry.error = null
          entry.items = action.payload.items
          entry.pagination = action.payload.pagination
          entry.hasData = true
          entry.updatedAt = Date.now()
          prune(state.listCache, keyOf(action.meta.arg))
        })
        .addCase(fetchList.rejected, (state, action) => {
          const entry = state.listCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.status = entry.hasData ? 'succeeded' : 'failed'
          entry.isFetching = false
          entry.error = action.payload
        })
        .addCase(fetchOne.pending, (state, action) => {
          const key = keyOf(action.meta.arg)
          const previous = state.recordCache[key]
          state.recordCache[key] = {
            record: previous?.record ?? null,
            hasData: previous?.hasData ?? false,
            updatedAt: previous?.updatedAt ?? 0,
            status: previous?.hasData ? 'succeeded' : 'loading',
            error: null,
            requestId: action.meta.requestId,
            isFetching: true,
          }
        })
        .addCase(fetchOne.fulfilled, (state, action) => {
          const entry = state.recordCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.record = action.payload
          entry.hasData = true
          entry.status = 'succeeded'
          entry.isFetching = false
          entry.error = null
          entry.updatedAt = Date.now()
          prune(state.recordCache, keyOf(action.meta.arg))
        })
        .addCase(fetchOne.rejected, (state, action) => {
          const entry = state.recordCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.status = entry.hasData ? 'succeeded' : 'failed'
          entry.isFetching = false
          entry.error = action.payload
        })
        .addCase(fetchOptions.pending, (state, action) => {
          const key = keyOf(action.meta.arg)
          const previous = state.optionsCache[key]
          state.optionsCache[key] = {
            items: previous?.items ?? [],
            hasData: previous?.hasData ?? false,
            updatedAt: previous?.updatedAt ?? 0,
            status: previous?.hasData ? 'succeeded' : 'loading',
            error: null,
            requestId: action.meta.requestId,
            isFetching: true,
          }
        })
        .addCase(fetchOptions.fulfilled, (state, action) => {
          const entry = state.optionsCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.items = action.payload
          entry.hasData = true
          entry.status = 'succeeded'
          entry.isFetching = false
          entry.error = null
          entry.updatedAt = Date.now()
          prune(state.optionsCache, keyOf(action.meta.arg))
        })
        .addCase(fetchOptions.rejected, (state, action) => {
          const entry = state.optionsCache[keyOf(action.meta.arg)]
          if (entry?.requestId !== action.meta.requestId) return
          entry.status = entry.hasData ? 'succeeded' : 'failed'
          entry.isFetching = false
          entry.error = action.payload
        })

      for (const thunk of [create, update, runAction]) {
        builder
          .addCase(thunk.pending, (state) => {
            state.mutationStatus = 'loading'
            state.mutationError = null
          })
          .addCase(thunk.fulfilled, (state) => {
            state.mutationStatus = 'succeeded'
            state.listCache = {}
            state.recordCache = {}
            state.optionsCache = {}
          })
          .addCase(thunk.rejected, (state, action) => {
            state.mutationStatus = 'failed'
            state.mutationError = action.payload
          })
      }
    },
  })

  return {
    reducer: slice.reducer,
    actions: slice.actions,
    thunks: { fetchList, fetchOne, fetchOptions, create, update, runAction },
    select: (state) => state[name],
    selectList: (state, params) => state[name].listCache[keyOf(params)] ?? EMPTY_LIST,
    selectOne: (state, id) => state[name].recordCache[keyOf(id)] ?? EMPTY_RECORD,
    selectOptions: (state, params) => state[name].optionsCache[keyOf(params)] ?? EMPTY_OPTIONS,
  }
}
