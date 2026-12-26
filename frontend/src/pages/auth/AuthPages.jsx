import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../../components/auth/AuthShell.jsx'
import GoogleSignInButton from '../../components/auth/GoogleSignInButton.jsx'
import { InputOTP } from '../../components/ui/input-otp.jsx'
import { useCooldown } from '../../hooks/useCooldown.js'
import {
  Field,
  FormDivider,
  FormFeedback,
  MailIcon,
  PasswordChecks,
  PasswordField,
  SubmitButton,
  UserIcon,
} from '../../components/auth/FormFields.jsx'
import {
  adminForgotPassword,
  adminLogin,
  clearAdminAuthFeedback,
  adminResetPassword,
  adminVerifyEmail,
  adminResendVerification,
  clearAdminAuthError,
} from '../../redux/admin/adminAuthSlice.js'
import {
  selectAdminAuthError,
  selectAdminAuthNotice,
  selectAdminRequestStatus,
  selectAdminVerificationCooldownUntil,
} from '../../redux/admin/adminSelectors.js'
import {
  clearUserAuthError,
  clearUserAuthFeedback,
  userForgotPassword,
  userGoogleLogin,
  userLogin,
  userRegister,
  userResendVerificationCode,
  userResetPassword,
  userVerifyEmail,
  userVerifyResetCode,
} from '../../redux/user/userAuthSlice.js'
import {
  selectUserAuthError,
  selectUserAuthNotice,
  selectUserRequestStatus,
  selectUserResetToken,
  selectUserVerificationCooldownUntil,
} from '../../redux/user/userSelectors.js'
import { useDispatch, useSelector } from 'react-redux'
import { gmailError } from '../../utils/validators.js'

const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

/** Messages left by another screen should not appear on this one. */
function useClearFeedback(action) {
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(action())
  }, [dispatch, action])
}

function GoogleOption({ onCredential, pending, pendingText }) {
  if (!GOOGLE_ENABLED && !import.meta.env.DEV) return null
  return (
    <>
      <FormDivider />
      <GoogleSignInButton onCredential={onCredential} />
      {pending && <p className="action-hint">{pendingText}</p>}
    </>
  )
}

function OtpExpirationTimer({ seconds, duration = 120 }) {
  const progress = Math.max(0, Math.min(100, (seconds / duration) * 100))
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainingSeconds = (seconds % 60).toString().padStart(2, '0')
  return (
    <div className={`otp-expiration${seconds === 0 ? ' otp-expired' : ''}`}>
      <div className="otp-expiration-topline">
        <span className="otp-loading-indicator" aria-hidden="true">
          <span />
        </span>
        <span>{seconds > 0 ? 'Code expires in' : 'This code has expired'}</span>
        <strong aria-live="polite">{minutes}:{remainingSeconds}</strong>
      </div>
      <div
        className="otp-expiration-track"
        role="progressbar"
        aria-label="Verification code expiration"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={seconds}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

export function UserLoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from?.pathname || '/dashboard'
  useClearFeedback(clearUserAuthFeedback)
  const error = useSelector(selectUserAuthError)
  const loginStatus = useSelector(selectUserRequestStatus('userLogin'))
  const googleStatus = useSelector(selectUserRequestStatus('userGoogleLogin'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleGoogleCredential = useCallback(async (credential) => {
    try {
      await dispatch(userGoogleLogin({ credential })).unwrap()
      navigate(destination, { replace: true })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }, [dispatch, navigate, destination])

  async function handleSubmit(event) {
    event.preventDefault()
    try {
      await dispatch(userLogin({ email, password })).unwrap()
      navigate(destination, { replace: true })
    } catch (requestError) {
      if (requestError?.requiresEmailVerification) {
        navigate('/verify-email', { state: { email } })
      }
    }
  }

  return (
    <AuthShell
      title="Welcome to HAGE"
      subtitle="Sign in or create an account to get started."
      activeTab="login"
    >
      <FormFeedback error={error || null} notice={!error ? location.state?.notice : null} />
      <form className="auth-form compact-auth-form" onSubmit={handleSubmit}>
        <Field
          id="email"
          label="Email address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
        />
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className="form-options">
          <span className="option-hint">Secure sign in</span>
          <Link className="text-link" to="/forgot-password">Forgot password?</Link>
        </div>
        <SubmitButton loading={loginStatus === 'pending'}>
          Continue
        </SubmitButton>
      </form>

      <GoogleOption
        onCredential={handleGoogleCredential}
        pending={googleStatus === 'pending'}
        pendingText="Signing in with Google…"
      />
    </AuthShell>
  )
}

export function UserRegisterPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const error = useSelector(selectUserAuthError)
  const registerStatus = useSelector(selectUserRequestStatus('userRegister'))
  const googleStatus = useSelector(selectUserRequestStatus('userGoogleLogin'))
  const [formError, setFormError] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  useClearFeedback(clearUserAuthFeedback)

  const handleGoogleCredential = useCallback(async (credential) => {
    try {
      await dispatch(userGoogleLogin({ credential })).unwrap()
      navigate('/dashboard')
    } catch {
      // The rejected action is shown from Redux state.
    }
  }, [dispatch, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const invalid = (firstName.trim().length < 2 || lastName.trim().length < 2 ? 'Each name needs at least 2 letters.' : '')
      || gmailError(email)
      || (password.length < 8 ? 'Your password needs at least 8 characters.' : '')
      || (password !== confirmPassword ? 'Your password and confirmation do not match.' : '')
    if (invalid) {
      setFormError(invalid)
      return
    }
    try {
      const result = await dispatch(userRegister({ firstName, lastName, email, password })).unwrap()
      navigate('/verify-email', { state: { email: result.user.email, codeSent: true } })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      title="Welcome to HAGE"
      subtitle="Sign up to create your account."
      activeTab="register"
    >
      <FormFeedback error={formError || error} />
      <form className="auth-form compact-auth-form signup-form" onSubmit={handleSubmit}>
        <div className="field-row">
          <Field
            id="firstName"
            label="First name"
            icon={<UserIcon />}
            autoComplete="given-name"
            maxLength={50}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            placeholder="First name"
          />
          <Field
            id="lastName"
            label="Last name"
            autoComplete="family-name"
            maxLength={50}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            placeholder="Last name"
          />
        </div>
        <Field
          id="email"
          label="Gmail address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
        />
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />
        <PasswordChecks password={password} confirm={confirmPassword} />
        <p className="field-hint">We’ll email a 6-digit verification code to your Gmail address.</p>
        <SubmitButton loading={registerStatus === 'pending'}>Create account</SubmitButton>
      </form>
      <GoogleOption
        onCredential={handleGoogleCredential}
        pending={googleStatus === 'pending'}
        pendingText="Creating your account with Google…"
      />
    </AuthShell>
  )
}

export function UserVerifyEmailPage() {
  return <VerificationPage admin={false} />
}

export function AdminVerifyEmailPage() {
  return <VerificationPage admin />
}

function VerificationPage({ admin }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const error = useSelector(admin ? selectAdminAuthError : selectUserAuthError)
  const notice = useSelector(admin ? selectAdminAuthNotice : selectUserAuthNotice)
  const verifyStatus = useSelector(admin
    ? selectAdminRequestStatus('adminVerifyEmail')
    : selectUserRequestStatus('userVerifyEmail'))
  const resendStatus = useSelector(admin
    ? selectAdminRequestStatus('adminResendVerification')
    : selectUserRequestStatus('userResendVerificationCode'))
  const cooldownUntil = useSelector(admin
    ? selectAdminVerificationCooldownUntil
    : selectUserVerificationCooldownUntil)
  const cooldown = useCooldown(cooldownUntil)
  const [email, setEmail] = useState(location.state?.email || '')
  const [code, setCode] = useState('')
  // null means no code was just sent from here, so there is nothing to count down.
  const [expiresIn, setExpiresIn] = useState(location.state?.codeSent ? 120 : null)
  useClearFeedback(admin ? clearAdminAuthError : clearUserAuthError)

  useEffect(() => {
    if (expiresIn === null || expiresIn <= 0) return undefined
    const timer = window.setTimeout(() => {
      setExpiresIn((current) => Math.max(0, current - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [expiresIn])

  async function handleVerify(event) {
    event.preventDefault()
    if (expiresIn === 0) return
    try {
      const action = admin ? adminVerifyEmail({ email, code }) : userVerifyEmail({ email, code })
      const result = await dispatch(action).unwrap()
      navigate(admin ? '/admin/login' : '/login', { state: { notice: result.message } })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  async function handleResend() {
    try {
      const action = admin ? adminResendVerification({ email }) : userResendVerificationCode({ email })
      await dispatch(action).unwrap()
      setExpiresIn(120)
      setCode('')
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      admin={admin}
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your Gmail address."
    >
      <FormFeedback error={error} notice={!error ? notice : null} />
      <form className="auth-form" onSubmit={handleVerify}>
        <Field
          id="email"
          label="Gmail address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@gmail.com"
        />
        <div className="field otp-field">
          <span className="field-label">Verification code</span>
          {expiresIn === null ? (
            <span className="field-hint">Codes last 2 minutes. If yours is older, request a new one below.</span>
          ) : (
            <OtpExpirationTimer seconds={expiresIn} />
          )}
          <InputOTP value={code} onChange={setCode} />
        </div>
        <SubmitButton
          loading={verifyStatus === 'pending'}
          disabled={expiresIn === 0 || code.length !== 6}
        >
          Verify email
        </SubmitButton>
      </form>
      <div className="resend-row">
        <span>Need a code?</span>
        <button
          type="button"
          className="text-button"
          disabled={!email || cooldown > 0 || resendStatus === 'pending'}
          onClick={handleResend}
        >
          {resendStatus === 'pending'
            ? 'Sending…'
            : cooldown > 0
              ? `Resend in ${cooldown}s`
              : 'Resend code'}
        </button>
      </div>
      <p className="auth-switch">
        <Link to={admin ? '/admin/login' : '/login'}>Return to sign in</Link>
      </p>
    </AuthShell>
  )
}

export function UserForgotPasswordPage() {
  return <ForgotPasswordPage admin={false} />
}

export function AdminForgotPasswordPage() {
  return <ForgotPasswordPage admin />
}

function ForgotPasswordPage({ admin }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const error = useSelector(admin ? selectAdminAuthError : selectUserAuthError)
  const notice = useSelector(admin ? selectAdminAuthNotice : selectUserAuthNotice)
  const status = useSelector(admin
    ? selectAdminRequestStatus('adminForgotPassword')
    : selectUserRequestStatus('userForgotPassword'))
  const [email, setEmail] = useState('')
  useClearFeedback(admin ? clearAdminAuthFeedback : clearUserAuthFeedback)

  async function handleSubmit(event) {
    event.preventDefault()
    try {
      const action = admin ? adminForgotPassword({ email }) : userForgotPassword({ email })
      await dispatch(action).unwrap()
      navigate(admin ? '/admin/reset-password' : '/reset-password', { state: { email } })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      admin={admin}
      title="Forgot your password?"
      subtitle="Enter your Gmail address and we’ll send a reset code if the account is eligible."
    >
      <FormFeedback error={error} notice={!error ? notice : null} />
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field
          id="email"
          label="Gmail address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@gmail.com"
        />
        <SubmitButton loading={status === 'pending'}>Send reset code</SubmitButton>
      </form>
      <p className="auth-switch">
        Remember your password? <Link to={admin ? '/admin/login' : '/login'}>Sign in</Link>
      </p>
    </AuthShell>
  )
}

export function UserResetPasswordPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const error = useSelector(selectUserAuthError)
  const notice = useSelector(selectUserAuthNotice)
  const resetToken = useSelector(selectUserResetToken)
  const verifyStatus = useSelector(selectUserRequestStatus('userVerifyResetCode'))
  const resetStatus = useSelector(selectUserRequestStatus('userResetPassword'))
  const [email, setEmail] = useState(location.state?.email || '')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  // The token is cleared as soon as the reset succeeds, a moment before the sign-in
  // page appears. This keeps the first step from flashing back in between.
  const [finishing, setFinishing] = useState(false)
  const verified = Boolean(resetToken) || finishing
  useClearFeedback(clearUserAuthError)

  async function handleVerify(event) {
    event.preventDefault()
    setFormError('')
    try {
      await dispatch(userVerifyResetCode({ email, code })).unwrap()
      setCode('')
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  async function handleReset(event) {
    event.preventDefault()
    setFormError('')
    if (newPassword.length < 8) {
      setFormError('Your new password needs at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError('Your new password and confirmation do not match.')
      return
    }
    setFinishing(true)
    try {
      const result = await dispatch(userResetPassword({
        email,
        resetToken,
        newPassword,
        confirmPassword,
      })).unwrap()
      navigate('/login', { state: { notice: result.message } })
    } catch {
      setFinishing(false) // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      title={verified ? 'Choose a new password' : 'Verify reset code'}
      subtitle={verified
        ? 'Your reset code is verified. Set a new password for your HAGE account.'
        : 'Enter the 6-digit code sent to your email to continue.'}
    >
      <FormFeedback error={formError || error} notice={!formError && !error ? notice : null} />
      {!verified ? (
        <form className="auth-form" onSubmit={handleVerify}>
          <Field
            id="email"
            label="Gmail address"
            icon={<MailIcon />}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@gmail.com"
          />
          <div className="field otp-field">
            <span className="field-label">Password reset code</span>
            <InputOTP value={code} onChange={setCode} />
          </div>
          <SubmitButton loading={verifyStatus === 'pending'}>Verify code</SubmitButton>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleReset}>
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
          <PasswordChecks password={newPassword} confirm={confirmPassword} />
          <SubmitButton loading={resetStatus === 'pending'}>Reset password</SubmitButton>
        </form>
      )}
      {!verified && (
        <p className="auth-switch">
          Need a different code? <Link to="/forgot-password">Request a new one</Link>
        </p>
      )}
    </AuthShell>
  )
}

export function AdminResetPasswordPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const error = useSelector(selectAdminAuthError)
  const status = useSelector(selectAdminRequestStatus('adminResetPassword'))
  const [email, setEmail] = useState(location.state?.email || '')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  useClearFeedback(clearAdminAuthError)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (newPassword.length < 8) {
      setFormError('Your new password needs at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError('Your new password and confirmation do not match.')
      return
    }
    try {
      const result = await dispatch(adminResetPassword({
        email,
        code,
        newPassword,
        confirmPassword,
      })).unwrap()
      navigate('/admin/login', { state: { notice: result.message } })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      admin
      title="Reset admin password"
      subtitle="Enter your reset code and choose a new password."
    >
      <FormFeedback error={formError || error} />
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field
          id="email"
          label="Admin Gmail address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@gmail.com"
        />
        <div className="field otp-field">
          <span className="field-label">Password reset code</span>
          <InputOTP value={code} onChange={setCode} />
        </div>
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
        <PasswordChecks password={newPassword} confirm={confirmPassword} />
        <SubmitButton loading={status === 'pending'}>Reset password</SubmitButton>
      </form>
      <p className="auth-switch"><Link to="/admin/login">Return to admin sign in</Link></p>
    </AuthShell>
  )
}

export function AdminLoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const error = useSelector(selectAdminAuthError)
  const status = useSelector(selectAdminRequestStatus('adminLogin'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  useClearFeedback(clearAdminAuthFeedback)

  async function handleSubmit(event) {
    event.preventDefault()
    try {
      await dispatch(adminLogin({ email, password })).unwrap()
      navigate(location.state?.from?.pathname || '/admin/dashboard', { replace: true })
    } catch {
      // The rejected action is shown from Redux state.
    }
  }

  return (
    <AuthShell
      admin
      title="Admin sign in"
      subtitle="Sign in with your authorized HAGE administrator account."
    >
      <FormFeedback error={error} notice={!error ? location.state?.notice : null} />
      <form className="auth-form" onSubmit={handleSubmit}>
        <Field
          id="email"
          label="Admin Gmail address"
          icon={<MailIcon />}
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@gmail.com"
        />
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className="form-options">
          <span className="option-hint">Restricted administrator access</span>
          <Link className="text-link" to="/admin/forgot-password">Forgot password?</Link>
        </div>
        <SubmitButton loading={status === 'pending'}>Sign in to portal</SubmitButton>
      </form>
      <div className="admin-links">
        <Link to="/admin/verify-email">Verify admin email</Link>
        <Link to="/login">User sign in</Link>
      </div>
    </AuthShell>
  )
}
