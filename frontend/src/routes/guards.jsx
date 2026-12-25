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
import { getUserProfile } from '../redux/user/userProfileSlice.js'
import { hasSessionHint } from '../utils/sessionHint.js'

const AUDIENCES = {
  user: { slice: 'userProfile', load: getUserProfile, login: '/login', home: '/dashboard' },
  admin: { slice: 'adminProfile', load: getAdminProfile, login: '/admin/login', home: '/admin/dashboard' },
}

export function RequireSession({ audience }) {
  const config = AUDIENCES[audience]
  const dispatch = useDispatch()
  const location = useLocation()
  const { sessionStatus, sessionNotice, signedOutByUser, error } = useSelector((state) => state[config.slice])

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
    const state = signedOutByUser
      ? { notice: sessionNotice }
      : { from: location, notice: sessionNotice || 'Sign in to continue.' }
    return <Navigate to={config.login} replace state={state} />
  }
  return <Outlet />
}

/** Sends people who are already signed in past the sign-in and register screens. */
export function GuestOnly({ audience }) {
  const config = AUDIENCES[audience]
  const dispatch = useDispatch()
  const location = useLocation()
  const sessionStatus = useSelector((state) => state[config.slice].sessionStatus)

  useEffect(() => {
    if (sessionStatus === 'unknown' && hasSessionHint(audience)) dispatch(config.load())
  }, [audience, config, dispatch, sessionStatus])

  if (sessionStatus === 'authenticated') {
    return <Navigate to={location.state?.from?.pathname || config.home} replace />
  }
  return <Outlet />
}
