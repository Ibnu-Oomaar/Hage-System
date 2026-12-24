import { useState } from 'react'
import Button from './Button.jsx'
import Icon from './Icon.jsx'

/** Sends the search text when submitted, and clears the filter when emptied. */
export default function SearchForm({ label, placeholder, onSearch, initialValue = '' }) {
  const [value, setValue] = useState(initialValue)

  return (
    <form
      className="flex min-w-0 flex-1 gap-2 sm:max-w-md"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(value.trim())
      }}
    >
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
          <Icon name="search" size={16} />
        </span>
        <input
          type="search"
          className="field-control !pl-9"
          placeholder={placeholder || label}
          value={value}
          maxLength={100}
          onChange={(event) => {
            setValue(event.target.value)
            if (!event.target.value) onSearch('')
          }}
        />
      </label>
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  )
}
