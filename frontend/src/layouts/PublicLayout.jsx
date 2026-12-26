import { Suspense, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import Footer from '../components/layout/Footer.jsx'
import PublicNavbar from '../components/navigation/PublicNavbar.jsx'
import { usePageEnter } from '../hooks/usePageEnter.js'
import { getUserProfile } from '../redux/user/userProfileSlice.js'
import { selectUserSession } from '../redux/user/userSelectors.js'
import { hasSessionHint } from '../utils/sessionHint.js'

export default function PublicLayout() {
  const dispatch = useDispatch()
  const session = useSelector(selectUserSession)
  const { pathname } = useLocation()
  const home = pathname === '/'
  const page = usePageEnter(pathname)

  useEffect(() => {
    if (session === 'unknown' && hasSessionHint('user')) dispatch(getUserProfile())
  }, [dispatch, session])

  return (
    <div className="landing flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
        Skip to content
      </a>
      <PublicNavbar />
      <main id="main" ref={page} className={`flex-1 overflow-x-clip ${home ? '' : 'pt-20'}`}>
        {/* Keeps the navigation on screen while a page loads. */}
        <Suspense fallback={<LoadingBlock className="min-h-svh" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {/* Chat needs an account; signed-out visitors are asked to sign in and then land on it. */}
      <Link
        to="/chat"
        className="pill-dark on-frame mono-label fixed bottom-4 right-4 z-20 flex h-12 items-center gap-2.5 rounded-full pl-3 pr-5 hover:brightness-125 max-sm:w-12 max-sm:justify-center max-sm:px-0"
      >
        <span className="orb" aria-hidden="true" />
        <span className="text-white max-sm:sr-only">Ask HAGE AI</span>
      </Link>
    </div>
  )
}
