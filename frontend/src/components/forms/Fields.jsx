import { useId } from 'react'
import { humanize } from '../../utils/format.js'

function Frame({ id, label, hint, error, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="mt-1 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

const described = (id, hint, error) => (hint || error ? `${id}-note` : undefined)

export function TextField({ label, hint, error, required = false, ...props }) {
  const id = useId()
  return (
    <Frame id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        className="field-control"
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={described(id, hint, error)}
        {...props}
      />
    </Frame>
  )
}

export function TextAreaField({ label, hint, error, required = false, rows = 4, ...props }) {
  const id = useId()
  return (
    <Frame id={id} label={label} hint={hint} error={error} required={required}>
      <textarea
        id={id}
        className="field-control"
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={described(id, hint, error)}
        {...props}
      />
    </Frame>
  )
}

/** `options` is a list of strings or of { value, label }. */
export function SelectField({ label, hint, error, required = false, options, placeholder, ...props }) {
  const id = useId()
  return (
    <Frame id={id} label={label} hint={hint} error={error} required={required}>
      <select
        id={id}
        className="field-control"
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
    </Frame>
  )
}

export function CheckboxField({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-medium">
      <input
        type="checkbox"
        className="size-4 accent-[var(--brand-purple)]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}

/** A compact dropdown for list filters. */
export function FilterSelect({ label, value, onChange, options, allLabel }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select className="field-control !w-auto max-w-56" value={value} onChange={(event) => onChange(event.target.value)}>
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
