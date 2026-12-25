import Toaster from './components/feedback/Toaster.jsx'
import { useThemeSync } from './hooks/useThemeSync.js'
import AppRoutes from './routes/AppRoutes.jsx'

export default function App() {
  useThemeSync()

  return (
    <>
      <AppRoutes />
      <Toaster />
    </>
  )
}
