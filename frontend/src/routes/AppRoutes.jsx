import { Suspense, useEffect } from 'react'
import { Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from '../components/feedback/ErrorBoundary.jsx'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import { adminRoutes } from './AdminRoutes.jsx'
import { publicRoutes } from './PublicRoutes.jsx'
import { userRoutes } from './UserRoutes.jsx'

export default function AppRoutes() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<LoadingBlock className="min-h-screen" />}>
        <Routes>
          {publicRoutes}
          {userRoutes}
          {adminRoutes}
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
