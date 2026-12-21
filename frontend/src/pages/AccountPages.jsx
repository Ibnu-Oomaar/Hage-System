import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import AuthShell from '../components/auth/AuthShell.jsx'
import { FormFeedback, PasswordField, SubmitButton } from '../components/auth/FormFields.jsx'
import {
  adminLogout,
  clearAdminAuthFeedback,
} from '../redux/admin/adminAuthSlice.js'
import { adminChangePassword, getAdminProfile } from '../redux/admin/adminProfileSlice.js'
import {
  selectAdminProfile,
  selectAdminProfileError,
  selectAdminProfileStatus,
} from '../redux/admin/adminSelectors.js'
import {
  userLogout,
  clearUserAuthFeedback,
} from '../redux/user/userAuthSlice.js'
import { getUserProfile, userChangePassword } from '../redux/user/userProfileSlice.js'
import {
  selectUserProfile,
  selectUserProfileError,
  selectUserProfileStatus,
} from '../redux/user/userSelectors.js'

export function UserAccountPage() {
  return <AccountPage admin={false} />
}

export function AdminAccountPage() {
  return <AccountPage admin />
}

function AccountPage({ admin }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const profile = useSelector(admin ? selectAdminProfile : selectUserProfile)
  const profileStatus = useSelector(admin ? selectAdminProfileStatus : selectUserProfileStatus)
  const profileError = useSelector(admin ? selectAdminProfileError : selectUserProfileError)
  const authError = useSelector((state) => admin ? state.adminAuth.error : state.userAuth.error)
  const authFeedbackClear = admin ? clearAdminAuthFeedback : clearUserAuthFeedback
  const loadProfile = admin ? getAdminProfile : getUserProfile
  const logout = admin ? adminLogout : userLogout
  const loginURL = admin ? '/admin/login' : '/login'
  const changeAction = admin ? adminChangePassword : userChangePassword
  const changePasswordStatus = useSelector((state) => admin
    ? state.adminProfile.changePasswordStatus
    : state.userProfile.changePasswordStatus)
  const notice = useSelector((state) => admin
    ? state.adminProfile.notice
    : state.userProfile.notice)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [logoutPending, setLogoutPending] = useState(false)
  const accountStatus = profile?.status
    ? `${profile.status.charAt(0)}${profile.status.slice(1).toLowerCase()}`
    : 'Unknown'

  useEffect(() => {
    dispatch(loadProfile())
  }, [dispatch, loadProfile])

  async function handleChangePassword(event) {
    event.preventDefault()
    setFormError('')
    dispatch(authFeedbackClear())
    if (newPassword !== confirmPassword) {
      setFormError('Your new password and confirmation do not match.')
      return
    }
    try {
      await dispatch(changeAction({ currentPassword, newPassword, confirmPassword })).unwrap()
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      // The rejected action is shown from the appropriate Redux profile state.
    }
  }

  async function handleLogout() {
    setLogoutPending(true)
    dispatch(authFeedbackClear())
    try {
      await dispatch(logout()).unwrap()
      navigate(loginURL, { replace: true })
    } catch {
      setLogoutPending(false)
    }
  }

  if ((profileError?.status === 401 || profileError?.status === 403) && profileStatus === 'failed') {
    return <Navigate to={loginURL} replace state={{ notice: 'Please sign in to continue.' }} />
  }

  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return (
      <AuthShell
        admin={admin}
        title="Loading your account"
        subtitle="Checking your secure HAGE session."
      >
        <div className="loading-panel"><span className="large-spinner" /> Loading profile…</div>
      </AuthShell>
    )
  }

  if (!profile && profileStatus === 'failed') {
    return (
      <AuthShell admin={admin} title="Couldn’t load your profile" subtitle="Your account remains protected.">
        <FormFeedback error={profileError} />
        <button className="secondary-button retry-button" onClick={() => dispatch(loadProfile())} type="button">
          Try again
        </button>
        <p className="auth-switch"><Link to={loginURL}>Return to sign in</Link></p>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      admin={admin}
      title={`Welcome, ${profile?.firstName || (admin ? 'Administrator' : 'there')}`}
      subtitle={admin
        ? 'Your administrator session is verified by HAGE.'
        : 'Your HAGE account session is verified.'}
    >
      <div className="account-summary">
        <div className="avatar-mark">{(profile?.firstName || 'H').slice(0, 1).toUpperCase()}</div>
        <div>
          <div className="account-name-row">
            <strong>{[profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || profile?.fullName}</strong>
            {profile?.isEmailVerified === true && (
              <span className="verified-badge" aria-label="Email verified" title="Email verified">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m5.3 10.1 3 3 6.5-6.5" />
                </svg>
                Verified
              </span>
            )}
          </div>
          <span>{profile?.email}</span>
        </div>
        <span className={`role-pill${admin ? ' role-admin' : ''}`}>{admin ? 'ADMIN' : 'USER'}</span>
      </div>

      <div className="account-facts">
        <div>
          <span>Account status</span>
          <strong>
            <i className={`status-dot status-${profile?.status?.toLowerCase() || 'unknown'}`} />
            {accountStatus}
          </strong>
        </div>
        <div>
          <span>Email verification</span>
          <strong>{profile?.isEmailVerified ? 'Verified' : 'Not verified'}</strong>
        </div>
        <div>
          <span>Sign-in method</span>
          <strong>{profile?.authProvider || 'Local'}</strong>
        </div>
      </div>

      {profile?.authProvider === 'GOOGLE' ? (
        <section className="password-section">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">ACCOUNT SECURITY</p>
              <h3>Password managed through Google</h3>
            </div>
            <span className="security-icon" aria-hidden="true">⌑</span>
          </div>
          <p className="field-hint">
            This account has no HAGE password. If you have added a password using password reset, sign out and use that flow to manage it.
          </p>
          <Link className="text-link account-reset-link" to={admin ? '/admin/forgot-password' : '/forgot-password'}>
            Go to password reset
          </Link>
        </section>
      ) : (
        <section className="password-section">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">ACCOUNT SECURITY</p>
              <h3>Change password</h3>
            </div>
            <span className="security-icon" aria-hidden="true">⌑</span>
          </div>
          <FormFeedback error={formError || profileError} notice={!formError && !profileError ? notice : null} />
          <form className="auth-form compact-form" onSubmit={handleChangePassword}>
            <PasswordField
              id="currentPassword"
              label="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <div className="field-row">
              <PasswordField
                id="newPassword"
                label="New password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
              />
              <PasswordField
                id="confirmPassword"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
              />
            </div>
            <SubmitButton loading={changePasswordStatus === 'loading'} className="compact-submit">
              Update password
            </SubmitButton>
            <p className="field-hint">Your new password must be at least 8 characters and differ from the current one.</p>
          </form>
        </section>
      )}

      <FormFeedback error={authError} />
      <div className="account-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={handleLogout}
          disabled={logoutPending}
        >
          {logoutPending ? 'Signing out…' : 'Sign out'}
        </button>
        <Link className="quiet-link" to={admin ? '/admin/login' : '/login'}>Back to sign in</Link>
      </div>
    </AuthShell>
  )
}
