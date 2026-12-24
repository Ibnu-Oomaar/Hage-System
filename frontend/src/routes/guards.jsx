/*
 * Route guards only decide what to show. The backend checks every protected
 * request itself, using the httpOnly session cookie.
 */
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState } from '../components/feedback/States.jsx'
import { LoadingBlock } from '../components/feedback/Spinner.jsx'
import { getAdminProfile } from '../redux/admin/adminProfileSlice.js'
import { selectAdminSession } from '../redux/admin/adminSelectors.js'
import { getUserProfile } from '../redux/user/userProfileSlice.js'
import { selectUserSession } from '../redux/user/userSelectors.js'
import { hasSessionHint } from '../utils/sessionHint.js'

const AUDIENCES = {
  user: { slice: 'userProfile', selectSession: selectUserSession, load: getUserProfile, login: '/login', home: '/dashboard' },
  admin: { slice: 'adminProfile', selectSession: selectAdminSession, load: getAdminProfile, login: '/admin/login', home: '/admin/dashboard' },
}

export function RequireSession({ audience }) {
  const config = AUDIENCES[audience]
  const dispatch = useDispatch()
  const location = useLocation()
  const sessionStatus = useSelector(config.selectSession)
  const error = useSelector((state) => state[config.slice].error)

  useEffect(() => {
    if (sessionStatus === 'unknown') dispatch(config.load())
  }, [config, dispatch, sessionStatus])

  if (sessionStatus === 'unknown' || sessionStatus === 'checking') {
    return <LoadingBlock className="min-h-screen" label="Checking your session…" />
  }
  if (sessionStatus === 'error') {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <ErrorState title="HAGE could not check your session" error={error} onRetry={() => dispatch(config.load())} />
      </div>
    )
  }
  if (sessionStatus === 'anonymous') {
    return <Navigate to={config.login} replace state={{ from: location, notice: 'Sign in to continue.' }} />
  }
  return <Outlet />
}

/** Sends people who are already signed in past the sign-in and register screens. */
export function GuestOnly({ audience }) {
  const config = AUDIENCES[audience]
  const dispatch = useDispatch()
  const location = useLocation()
  const sessionStatus = useSelector(config.selectSession)

  useEffect(() => {
    if (sessionStatus === 'unknown' && hasSessionHint(audience)) dispatch(config.load())
  }, [audience, config, dispatch, sessionStatus])

  if (sessionStatus === 'checking') {
    return <LoadingBlock className="min-h-screen" label="Checking your session…" />
  }
  if (sessionStatus === 'authenticated') {
    return <Navigate to={location.state?.from?.pathname || config.home} replace />
  }
  return <Outlet />
}
