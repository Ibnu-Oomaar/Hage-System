import { newOption } from '../../utils/resourceForm.js'
import Button from '../common/Button.jsx'
import Icon from '../common/Icon.jsx'

/** Answer options of a choice question: label, stored value and score. */
export default function OptionsEditor({ options, onChange, error }) {
  const update = (key, patch) => onChange(options.map((option) => (option.key === key ? { ...option, ...patch } : option)))

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Answer options</legend>
      <div className="space-y-2">
        {options.map((option, index) => (
          <div key={option.key} className="grid grid-cols-[1fr_1fr_5rem_auto] items-center gap-2 max-sm:grid-cols-[1fr_5rem_auto]">
            <input
              className="field-control max-sm:col-span-3"
              placeholder="Label shown to students"
              aria-label={`Option ${index + 1} label`}
              value={option.label}
              onChange={(event) => update(option.key, { label: event.target.value })}
            />
            <input
              className="field-control"
              placeholder="Value (from label)"
              aria-label={`Option ${index + 1} value`}
              value={option.value}
              onChange={(event) => update(option.key, { value: event.target.value })}
            />
            <input
              className="field-control"
              type="number"
              min="0"
              aria-label={`Option ${index + 1} score`}
              value={option.score}
              onChange={(event) => update(option.key, { score: event.target.value })}
            />
            <button
              type="button"
              className="rounded-lg p-2 text-muted hover:text-danger disabled:opacity-40"
              disabled={options.length <= 2}
              onClick={() => onChange(options.filter((item) => item.key !== option.key))}
              aria-label={`Remove option ${index + 1}`}
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" icon="plus" onClick={() => onChange([...options, newOption()])}>
          Add option
        </Button>
        <span className="text-xs text-muted">The number is the score added to the question’s category.</span>
      </div>
    </fieldset>
  )
}
