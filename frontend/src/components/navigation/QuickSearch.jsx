import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../common/Icon.jsx'

/**
 * Finds a page by name, or sends the typed text to a list page's own search.
 * `pages` are { to, label }; `scopes` are lists that accept `?search=`.
 */
export default function QuickSearch({ pages, scopes = [], autoFocus = false }) {
  const navigate = useNavigate()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const text = query.trim()
  const matches = pages
    .filter((page) => page.label.toLowerCase().includes(text.toLowerCase()))
    .map((page) => ({ key: page.to, label: page.label, to: page.to }))
  const searches = text
    ? scopes.map((scope) => ({
        key: `search:${scope.to}`,
        label: `Search ${scope.label} for “${text}”`,
        to: `${scope.to}?search=${encodeURIComponent(text)}`,
      }))
    : []
  const options = [...matches, ...searches]

  function go(option) {
    if (!option) return
    setQuery('')
    setOpen(false)
    navigate(option.to)
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') setOpen(false)
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((index) => (options.length ? (index + step + options.length) % options.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      go(options[active])
    }
  }

  return (
    <div className="relative w-full max-w-md">
      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
        <Icon name="search" size={16} />
      </span>
      <input
        type="text"
        role="combobox"
        autoFocus={autoFocus}
        aria-label={scopes.length ? 'Search HAGE' : 'Find a page'}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
        className="h-10 w-full rounded-full border border-line bg-card pl-10 pr-4 text-sm text-ink placeholder:text-muted"
        placeholder={scopes.length ? 'Search students, universities, faculties' : 'Find a page'}
        value={query}
        maxLength={100}
        onChange={(event) => {
          setQuery(event.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="absolute left-0 right-0 top-12 z-40 max-h-80 overflow-y-auto rounded-2xl border border-line bg-raised p-1.5 shadow-xl"
        >
          {options.length === 0 && <li className="px-3 py-2 text-sm text-muted">No page has that name.</li>}
          {options.map((option, index) => (
            <li
              key={option.key}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={`cursor-pointer truncate rounded-xl px-3 py-2 text-sm ${index === active ? 'bg-card' : ''}`}
              onPointerEnter={() => setActive(index)}
              // Keeps the input focused so its blur does not close the list first.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => go(option)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
