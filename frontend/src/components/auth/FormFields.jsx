import { useState } from 'react'
import Icon from '../common/Icon.jsx'

export const MailIcon = () => <Icon name="mail" size={17} />
export const UserIcon = () => <Icon name="user" size={17} />
export const LockIcon = () => <Icon name="lock" size={17} />

export function Field({
  id,
  label,
  icon,
  type = 'text',
  autoComplete,
  inputMode,
  minLength,
  maxLength,
  value,
  onChange,
  required = true,
  placeholder,
  autoFocus = false,
}) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <span className="input-wrap">
        {icon && <span className="input-icon">{icon}</span>}
        <input
          className={`field-control${icon ? ' !pl-11' : ''}`}
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          inputMode={inputMode}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder || label}
          required={required}
          autoFocus={autoFocus}
        />
      </span>
    </div>
  )
}

export function PasswordField({ id, label, value, onChange, autoComplete = 'current-password' }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <span className="input-wrap">
        <span className="input-icon"><LockIcon /></span>
        <input
          className="field-control !pl-11 !pr-12"
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={label}
          required
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
        </button>
      </span>
    </div>
  )
}

/** What a new password still needs, ticking off as it is typed. */
export function PasswordChecks({ password, confirm, current }) {
  const checks = [
    ['At least 8 characters', password.length >= 8],
    // Only the change-password form knows the old one.
    ...(current === undefined
      ? []
      : [['Different from your current password', password.length > 0 && password !== current]]),
    ['Both passwords match', password.length > 0 && password === confirm],
  ]
  return (
    <ul className="password-checks">
      {checks.map(([text, met]) => (
        <li key={text} className={met ? 'met' : undefined}>
          <span aria-hidden="true">
            <Icon name="check" size={12} />
          </span>
          {text}
          <span className="sr-only">{met ? ' (done)' : ' (not yet)'}</span>
        </li>
      ))}
    </ul>
  )
}

export function FormFeedback({ error, notice }) {
  if (!error && !notice) return null
  const message = typeof error === 'string' ? error : error?.message
  return (
    <div
      className={`form-feedback ${error ? 'feedback-error' : 'feedback-success'}`}
      role={error ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="feedback-icon" aria-hidden="true">{error ? '!' : '✓'}</span>
      <span>{message || notice}</span>
    </div>
  )
}

export function SubmitButton({ children, loading = false, disabled = false, className = '' }) {
  return (
    <button className={`submit-button ${className}`} type="submit" disabled={loading || disabled}>
      <span>{loading ? 'Please wait…' : children}</span>
      {loading ? <span className="button-spinner" aria-hidden="true" /> : <Icon name="arrow" />}
    </button>
  )
}

export function FormDivider({ children = 'or' }) {
  return (
    <div className="form-divider">
      <span />
      <em>{children}</em>
      <span />
    </div>
  )
}
