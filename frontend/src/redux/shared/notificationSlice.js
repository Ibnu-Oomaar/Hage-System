import { createSlice, nanoid } from '@reduxjs/toolkit'

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { items: [] },
  reducers: {
    notify: {
      reducer(state, action) {
        state.items = [...state.items.slice(-3), action.payload]
      },
      prepare: (message, type = 'success') => ({ payload: { id: nanoid(), message, type } }),
    },
    dismissNotification(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload)
    },
  },
})

export const { notify, dismissNotification } = notificationSlice.actions
export default notificationSlice.reducer
