/** A small pill switch for choosing which series a chart shows. */
export default function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full border border-line p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            value === option.value ? 'bg-ink text-page' : 'text-muted hover:text-ink'
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
