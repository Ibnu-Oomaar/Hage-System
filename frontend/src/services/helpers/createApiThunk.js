import { createAsyncThunk } from '@reduxjs/toolkit'
import { toApiError } from './apiError.js'

export function createApiThunk(type, request, options) {
  return createAsyncThunk(
    type,
    async (arg, thunkApi) => {
      try {
        return await request(arg, thunkApi)
      } catch (error) {
        return thunkApi.rejectWithValue(toApiError(error))
      }
    },
    options,
  )
}
