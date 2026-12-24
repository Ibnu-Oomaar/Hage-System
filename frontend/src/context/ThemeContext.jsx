import {createContext, useCallback, useContext, useMemo} from 'react'
import {useDispatch, useSelector} from 'react-redux'
import {selectResolvedTheme, setThemePreference} from '../redux/shared/themeSlice.js'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const dispatch = useDispatch()
  const theme = useSelector(selectResolvedTheme)

  const setTheme = useCallback((nextTheme) => {
    if (nextTheme !== 'light' && nextTheme !== 'dark') return
    dispatch(setThemePreference(nextTheme))
  }, [dispatch])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [setTheme, theme, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider.')
  return context
}
