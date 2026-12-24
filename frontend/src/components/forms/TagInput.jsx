import { useId, useState } from 'react'
import Button from '../common/Button.jsx'
import Icon from '../common/Icon.jsx'

/** Edits a list of short strings. Enter or "Add" appends the typed value. */
export default function TagInput({ label, values, onChange, placeholder, hint, error, required = false, maxLength = 200 }) {
  const id = useId()
  const [draft, setDraft] = useState('')

  function add() {
    const next = draft.trim()
    if (!next) return
    if (!values.includes(next)) onChange([...values, next])
    setDraft('')
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="field-control"
          value={draft}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
          onBlur={add}
        />
        <Button variant="secondary" icon="plus" onClick={add} aria-label={`Add to ${label}`}>
          Add
        </Button>
      </div>
      {(error || hint) && <p className={`mt-1 text-xs ${error ? 'text-danger' : 'text-muted'}`}>{error || hint}</p>}
      {values.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {values.map((value) => (
            <li
              key={value}
              className="flex max-w-full items-center gap-1.5 rounded-full border border-line bg-card py-1 pl-3 pr-1.5 text-sm"
            >
              <span className="truncate">{value}</span>
              <button
                type="button"
                className="rounded-full p-0.5 text-muted hover:text-danger"
                onClick={() => onChange(values.filter((item) => item !== value))}
                aria-label={`Remove ${value}`}
              >
                <Icon name="close" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
