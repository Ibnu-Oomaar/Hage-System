import { useId, useState } from 'react'
import { humanize } from '../../utils/format.js'
import Icon from '../common/Icon.jsx'

/*
 * One look for every form field: label row, control, then a message on the left
 * and a character count on the right. The required mark sits outside the label,
 * so the field's accessible name stays clean.
 */
export function FieldFrame({ id, label, hint, error, required, optional = !required, count, max, aside, children }) {
  const showCount = count !== undefined && max !== undefined
  return (
    <div data-invalid={error ? 'true' : undefined}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-baseline gap-1">
          <label htmlFor={id} className="text-sm font-semibold">
            {label}
          </label>
          {required && <span className="text-primary" aria-hidden="true">*</span>}
        </span>
        {aside || (optional && <span className="shrink-0 text-xs text-muted">Optional</span>)}
      </div>
      {children}
      {(error || hint || showCount) && (
        <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
          {error ? (
            <p id={`${id}-note`} className="flex items-start gap-1.5 font-medium text-danger">
              <Icon name="info" size={13} className="mt-px" />
              {error}
            </p>
          ) : (
            <p id={`${id}-note`} className="leading-5 text-muted">
              {hint}
            </p>
          )}
          {showCount && (
            <span className={`shrink-0 tabular-nums ${count >= max ? 'font-semibold text-warning' : 'text-muted'}`}>
              {count}/{max}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

const described = (id, hint, error) => (hint || error ? `${id}-note` : undefined)

/** An icon drawn inside the left edge of a control. */
export function WithIcon({ icon, children }) {
  if (!icon) return children
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-[0.875rem] text-muted">
        <Icon name={icon} size={17} />
      </span>
      {children}
    </div>
  )
}

const counted = (maxLength) => (maxLength >= 100 ? maxLength : undefined)

export function TextField({ label, hint, error, required = false, icon, maxLength, value, trailing, ...props }) {
  const id = useId()
  const max = counted(maxLength)
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      max={max}
      count={max && String(value ?? '').length}
    >
      <div className="relative">
        <WithIcon icon={icon}>
          <input
            id={id}
            className={`field-control ${icon ? '!pl-10' : ''} ${trailing ? '!pr-12' : ''}`}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={described(id, hint, error)}
            maxLength={maxLength}
            value={value}
            {...props}
          />
        </WithIcon>
        {trailing && <span className="absolute right-1.5 top-1/2 flex -translate-y-1/2">{trailing}</span>}
      </div>
    </FieldFrame>
  )
}

/** A password box with its own show and hide button. */
export function PasswordInput({ label, ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <TextField
      label={label}
      icon="lock"
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className="rounded-lg p-2 text-muted hover:bg-card hover:text-ink"
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
        </button>
      }
    />
  )
}

export function TextAreaField({ label, hint, error, required = false, rows = 4, maxLength, value, ...props }) {
  const id = useId()
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      max={maxLength}
      count={maxLength && String(value ?? '').length}
    >
      <textarea
        id={id}
        className="field-control resize-y leading-6"
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={described(id, hint, error)}
        maxLength={maxLength}
        value={value}
        {...props}
      />
    </FieldFrame>
  )
}

/** `options` is a list of strings or of { value, label }. */
export function SelectField({ label, hint, error, required = false, options, placeholder, icon, ...props }) {
  const id = useId()
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} required={required}>
      <WithIcon icon={icon}>
        <select
          id={id}
          className={`field-control field-select ${icon ? '!pl-10' : ''}`}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={described(id, hint, error)}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value
            return (
              <option key={value} value={value}>
                {typeof option === 'string' ? humanize(option) : option.label}
              </option>
            )
          })}
        </select>
      </WithIcon>
    </FieldFrame>
  )
}

/** An on/off setting, shown as a switch. */
export function CheckboxField({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-raised px-4 py-3">
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs leading-5 text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}

/** A compact dropdown for list filters. */
export function FilterSelect({ label, value, onChange, options, allLabel }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select className="field-control field-select !w-auto max-w-56" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => {
          const optionValue = typeof option === 'string' ? option : option.value
          return (
            <option key={optionValue} value={optionValue}>
              {typeof option === 'string' ? humanize(option) : option.label}
            </option>
          )
        })}
      </select>
    </label>
  )
}
