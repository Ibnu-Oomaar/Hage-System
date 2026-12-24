import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  DARK_QUERY,
  THEME_STORAGE_KEY,
  selectResolvedTheme,
  selectThemePreference,
  setThemePreference,
  systemThemeChanged,
} from '../redux/shared/themeSlice.js'

/** Keeps the document, storage and the device setting in step with the store. */
export function useThemeSync() {
  const dispatch = useDispatch()
  const preference = useSelector(selectThemePreference)
  const theme = useSelector(selectResolvedTheme)

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY)
    const update = () => dispatch(systemThemeChanged(query.matches ? 'dark' : 'light'))
    const fromOtherTab = (event) => {
      if (event.key === THEME_STORAGE_KEY) dispatch(setThemePreference(event.newValue || 'system'))
    }

    update()
    query.addEventListener('change', update)
    window.addEventListener('storage', fromOtherTab)
    return () => {
      query.removeEventListener('change', update)
      window.removeEventListener('storage', fromOtherTab)
    }
  }, [dispatch])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff')
  }, [theme])

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
      // The theme still applies for this visit when storage is blocked.
    }
  }, [preference])
}
