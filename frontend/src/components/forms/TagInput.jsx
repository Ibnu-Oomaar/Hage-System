import { useId, useState } from 'react'
import Icon from '../common/Icon.jsx'
import { FieldFrame } from './Fields.jsx'

/** Edits a list of short strings. Enter, comma or "Add" turns the typed text into a chip. */
export default function TagInput({ label, values, onChange, placeholder, hint, error, required = false, maxLength = 200, suggestions = [] }) {
  const id = useId()
  const [draft, setDraft] = useState('')
  const has = (list, text) => list.some((item) => item.toLowerCase() === text.toLowerCase())
  const open = suggestions.filter((item) => !has(values, item))
  // With suggestions under the box, the form explains Enter once for all of them.
  const note = hint || (suggestions.length ? '' : 'Press Enter after each one.')

  // A pasted "a, b, c" becomes three entries, the same as typing commas.
  function add(text = draft) {
    const next = [...values]
    for (const part of text.split(',')) {
      const item = part.trim()
      if (item && !has(next, item)) next.push(item)
    }
    if (next.length !== values.length) onChange(next)
  }

  function addDraft() {
    if (!draft.trim()) return
    add(draft)
    setDraft('')
  }

  return (
    <FieldFrame id={id} label={label} hint={note} error={error} required={required}>
      <div className="field-box" data-invalid={error ? 'true' : undefined}>
        {values.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 px-2.5 pt-2.5">
            {values.map((value) => (
              <li
                key={value}
                className="chip flex max-w-full items-center gap-1 rounded-lg py-1 pl-2.5 pr-1 text-sm font-medium"
              >
                <span className="truncate">{value}</span>
                <button
                  type="button"
                  className="rounded-md p-0.5 hover:text-danger"
                  onClick={() => onChange(values.filter((item) => item !== value))}
                  aria-label={`Remove ${value}`}
                >
                  <Icon name="close" size={13} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2 pr-1.5">
          <input
            id={id}
            className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm outline-none"
            value={draft}
            maxLength={maxLength}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={note || error ? `${id}-note` : undefined}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ',') {
                event.preventDefault()
                addDraft()
              }
            }}
            onBlur={addDraft}
          />
          <button
            type="button"
            className="flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-card"
            onClick={addDraft}
            aria-label={`Add to ${label}`}
          >
            <Icon name="plus" size={14} />
            Add
          </button>
        </div>
      </div>
      {open.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {open.map((item) => (
            <li key={item}>
              <button
                type="button"
                className="flex items-center gap-1 rounded-full border border-dashed border-line px-2.5 py-1 text-xs font-medium text-muted transition hover:border-primary hover:text-primary"
                // Keeps focus in the box, so half-typed text is not added by accident.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(item)}
                aria-label={`Add ${item} to ${label}`}
              >
                <Icon name="plus" size={11} />
                {item}
              </button>
            </li>
          ))}
        </ul>
      )}
    </FieldFrame>
  )
}
