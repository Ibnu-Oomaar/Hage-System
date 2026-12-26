import { slugify } from '../../utils/format.js'
import { newOption } from '../../utils/resourceForm.js'
import Button from '../common/Button.jsx'
import Icon from '../common/Icon.jsx'

/** Answer options of a choice question: label, stored value and score. */
export default function OptionsEditor({ options, onChange, error }) {
  const update = (key, patch) => onChange(options.map((option) => (option.key === key ? { ...option, ...patch } : option)))
  const columns = 'grid grid-cols-[1.5rem_1fr_1fr_5rem_2rem] items-center gap-2 max-sm:grid-cols-[1.5rem_1fr_4.5rem_2rem]'

  return (
    <fieldset data-invalid={error ? 'true' : undefined}>
      <legend className="mb-1.5 text-sm font-semibold">
        Answer options<span className="ml-1 text-primary" aria-hidden="true">*</span>
      </legend>
      <div className="rounded-xl border border-line bg-raised">
        <div className={`${columns} border-b border-line px-3 py-2 text-xs font-medium text-muted`} aria-hidden="true">
          <span />
          <span className="max-sm:col-span-3">Label students see</span>
          <span className="max-sm:hidden">Stored value</span>
          <span className="max-sm:hidden">Score</span>
        </div>
        <ul>
          {options.map((option, index) => (
            <li key={option.key} className={`${columns} border-b border-line px-3 py-2.5 last:border-b-0`}>
              <span className="chip flex size-6 items-center justify-center rounded-md text-xs font-semibold" aria-hidden="true">
                {index + 1}
              </span>
              <input
                className="field-control max-sm:col-span-3"
                placeholder="For example, Very much"
                aria-label={`Option ${index + 1} label`}
                value={option.label}
                onChange={(event) => update(option.key, { label: event.target.value })}
              />
              <input
                className="field-control max-sm:col-start-2"
                placeholder={slugify(option.label) || 'From the label'}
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
                className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-danger disabled:opacity-30"
                disabled={options.length <= 2}
                onClick={() => onChange(options.filter((item) => item.key !== option.key))}
                aria-label={`Remove option ${index + 1}`}
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" icon="plus" onClick={() => onChange([...options, newOption()])}>
          Add option
        </Button>
        <span className="text-xs text-muted">The score is added to this question’s section or RIASEC dimension.</span>
      </div>
    </fieldset>
  )
}
