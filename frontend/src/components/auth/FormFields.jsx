import { useState } from 'react'

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="14" rx="3" />
      <path d="m5 7 7 5.5L19 7" />
    </svg>
  )
}

export function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.5-3.3 2.8-5 7-5s6.5 1.7 7 5" />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
    </svg>
  )
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 12h14m-6-6 6 6-6 6" />
    </svg>
  )
}

export function Field({
  id,
  label,
  icon,
  type = 'text',
  autoComplete,
  inputMode,
  maxLength,
  value,
  onChange,
  required = true,
  placeholder,
  autoFocus = false,
}) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="input-wrap">
        {icon && <span className="input-icon">{icon}</span>}
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          placeholder={placeholder || label}
          required={required}
          autoFocus={autoFocus}
        />
      </span>
    </label>
  )
}

export function PasswordField({ id, label, value, onChange, autoComplete = 'current-password' }) {
  const [visible, setVisible] = useState(false)
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="input-wrap">
        <span className="input-icon"><LockIcon /></span>
        <input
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
          {visible ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
              <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.7 4.5 9.5 6-.4.8-1.6 2.3-3.4 3.6M6.2 6.3C4.3 7.5 3 9.3 2.5 11c.8 1.5 4.3 6 9.5 6 1 0 1.9-.2 2.7-.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
          )}
        </button>
      </span>
    </label>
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
      {loading ? <span className="button-spinner" aria-hidden="true" /> : <ArrowIcon />}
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
