import { createSlice } from '@reduxjs/toolkit'
import { createApiThunk } from '../../services/helpers/createApiThunk.js'

/**
 * A list + detail + mutation slice for one backend resource.
 * `name` must match the key the reducer is registered under in the store.
 */
export function createResourceSlice(name, api) {
  const fetchList = createApiThunk(`${name}/fetchList`, (params) => api.list(params))
  const fetchOne = createApiThunk(`${name}/fetchOne`, (id) => api.get(id))
  // Up to 100 records for dropdowns and related lists, kept apart from the paged list.
  const fetchOptions = createApiThunk(`${name}/fetchOptions`, async (params) => {
    const { items } = await api.list({ limit: 100, ...params })
    return items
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
    items: [],
    pagination: { page: 1, totalPages: 0, total: 0 },
    listStatus: 'idle',
    listError: null,
    listRequestId: null,
    current: null,
    currentStatus: 'idle',
    currentError: null,
    currentRequestId: null,
    mutationStatus: 'idle',
    mutationError: null,
    options: [],
    optionsStatus: 'idle',
  }

  const slice = createSlice({
    name,
    initialState,
    reducers: {
      clearMutation(state) {
        state.mutationStatus = 'idle'
        state.mutationError = null
      },
      clearCurrent(state) {
        state.current = null
        state.currentStatus = 'idle'
        state.currentError = null
      },
    },
    extraReducers(builder) {
      builder
        .addCase(fetchList.pending, (state, action) => {
          state.listStatus = 'loading'
          state.listError = null
          state.listRequestId = action.meta.requestId
        })
        .addCase(fetchList.fulfilled, (state, action) => {
          // A slower, older search must not overwrite a newer one.
          if (state.listRequestId !== action.meta.requestId) return
          state.listStatus = 'succeeded'
          state.items = action.payload.items
          state.pagination = action.payload.pagination
        })
        .addCase(fetchList.rejected, (state, action) => {
          if (state.listRequestId !== action.meta.requestId) return
          state.listStatus = 'failed'
          state.listError = action.payload
          state.items = []
        })
        .addCase(fetchOne.pending, (state, action) => {
          state.current = null
          state.currentStatus = 'loading'
          state.currentError = null
          state.currentRequestId = action.meta.requestId
        })
        .addCase(fetchOne.fulfilled, (state, action) => {
          if (state.currentRequestId !== action.meta.requestId) return
          state.current = action.payload
          state.currentStatus = 'succeeded'
        })
        .addCase(fetchOne.rejected, (state, action) => {
          if (state.currentRequestId !== action.meta.requestId) return
          state.currentStatus = 'failed'
          state.currentError = action.payload
        })

      builder
        .addCase(fetchOptions.pending, (state) => {
          state.options = []
          state.optionsStatus = 'loading'
        })
        .addCase(fetchOptions.fulfilled, (state, action) => {
          state.options = action.payload
          state.optionsStatus = 'succeeded'
        })
        .addCase(fetchOptions.rejected, (state) => {
          state.optionsStatus = 'failed'
        })

      for (const thunk of [create, update, runAction]) {
        builder
          .addCase(thunk.pending, (state) => {
            state.mutationStatus = 'loading'
            state.mutationError = null
          })
          .addCase(thunk.fulfilled, (state) => {
            state.mutationStatus = 'succeeded'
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
  }
}
