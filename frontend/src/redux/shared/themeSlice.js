import { createSlice } from '@reduxjs/toolkit'

export const THEME_STORAGE_KEY = 'hage-theme'
export const THEME_PREFERENCES = ['system', 'light', 'dark']
export const DARK_QUERY = '(prefers-color-scheme: dark)'

function readPreference() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return THEME_PREFERENCES.includes(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: () => ({
    preference: readPreference(),
    systemTheme: window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light',
  }),
  reducers: {
    setThemePreference(state, action) {
      if (THEME_PREFERENCES.includes(action.payload)) state.preference = action.payload
    },
    systemThemeChanged(state, action) {
      state.systemTheme = action.payload
    },
  },
})

export const { setThemePreference, systemThemeChanged } = themeSlice.actions
export const selectThemePreference = (state) => state.theme.preference
export const selectResolvedTheme = (state) =>
  state.theme.preference === 'system' ? state.theme.systemTheme : state.theme.preference
export default themeSlice.reducer
