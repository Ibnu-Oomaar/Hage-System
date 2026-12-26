import { useRef, useState } from 'react'
import { slugify } from '../../utils/format.js'
import { toPayload, toValues, validate, visibleFields } from '../../utils/resourceForm.js'
import Button from '../common/Button.jsx'
import { Alert } from '../feedback/States.jsx'
import { CheckboxField, SelectField, TextAreaField, TextField } from '../forms/Fields.jsx'
import ImageField from '../forms/ImageField.jsx'
import OptionsEditor from '../forms/OptionsEditor.jsx'
import TagInput from '../forms/TagInput.jsx'

const INPUT_TYPES = { number: 'number', email: 'email' }

function Field({ field, value, record, error, onChange }) {
  const common = { label: field.label, hint: field.hint, error, required: field.required }

  if (field.type === 'options') return <OptionsEditor options={value} onChange={onChange} error={error} />
  if (field.type === 'tags') {
    return <TagInput {...common} values={value} onChange={onChange} placeholder={field.placeholder} />
  }
  if (field.type === 'checkbox') {
    return <CheckboxField label={field.label} hint={field.hint} checked={value} onChange={onChange} />
  }
  if (field.type === 'image') {
    return <ImageField {...common} shape={field.shape} value={value} onChange={onChange} maxLength={field.maxLength} />
  }

  const change = (event) => onChange(event.target.value)
  if (field.type === 'textarea') {
    return (
      <TextAreaField
        {...common}
        value={value}
        onChange={change}
        maxLength={field.maxLength}
        rows={field.rows}
        placeholder={field.placeholder}
      />
    )
  }
  if (field.type === 'select') {
    const options = typeof field.options === 'function' ? field.options(record) : field.options
    return (
      <SelectField {...common} icon={field.icon} value={value} onChange={change} options={options} placeholder={field.placeholder} />
    )
  }
  return (
    <TextField
      {...common}
      icon={field.icon}
      // Addresses are checked by validate(), which gives a clearer message.
      type={INPUT_TYPES[field.type] || 'text'}
      inputMode={field.type === 'url' ? 'url' : undefined}
      min={field.min}
      max={field.max}
      maxLength={field.maxLength}
      placeholder={field.placeholder}
      autoComplete="off"
      value={value}
      onChange={change}
    />
  )
}

/** Fields that share a `section` title are drawn together, in the order given. */
function bySection(fields) {
  const sections = []
  for (const field of fields) {
    const title = field.section || ''
    let section = sections.find((item) => item.title === title)
    if (!section) sections.push((section = { title, note: '', fields: [] }))
    section.note ||= field.sectionNote || ''
    section.fields.push(field)
  }
  return sections
}

/**
 * `record` is null when creating. `onSubmit(body)` sends the request.
 * `preview(values, record)` draws how the record will look.
 */
export default function ResourceForm({ fields, record, transform, preview, submitLabel, loading, error, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toValues(fields, record))
  const [errors, setErrors] = useState({})
  // While creating, the slug follows the name until the admin types their own.
  const [slugEdited, setSlugEdited] = useState(Boolean(record))
  const formRef = useRef(null)
  const problems = Object.values(errors).filter(Boolean).length

  function update(field, value) {
    // A web address has no capitals or spaces.
    const clean = field.name === 'slug' ? value.toLowerCase().replace(/\s+/g, '-') : value
    const next = { ...values, [field.name]: clean }
    if (field.name === 'slug') setSlugEdited(true)
    const source = fields.find((item) => item.name === 'slug')?.slugFrom
    if (field.name === source && !slugEdited) next.slug = slugify(value)
    setValues(next)
    if (errors[field.name]) setErrors({ ...errors, [field.name]: undefined })
  }

  function submit(event) {
    event.preventDefault()
    const found = validate(fields, values, record)
    setErrors(found)
    if (Object.keys(found).length) {
      // Once the messages are on screen, take the admin to the first one.
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector('[data-invalid="true"]')
        first?.scrollIntoView({ block: 'center' })
        first?.querySelector('input, textarea, select')?.focus({ preventScroll: true })
      })
      return
    }
    const body = toPayload(fields, values, record)
    onSubmit(transform ? transform(body, record) : body)
  }

  return (
    <form onSubmit={submit} noValidate ref={formRef}>
      {preview && (
        <div className="mb-6">
          <p className="mb-2 text-xs font-medium text-muted">How it will look</p>
          {preview(values, record)}
        </div>
      )}

      <div className="space-y-7">
        {bySection(visibleFields(fields, values)).map((section) => (
          <section key={section.title} aria-label={section.title || undefined}>
            {section.title && (
              <div className="mb-4 flex items-center gap-3">
                <h3 className="whitespace-nowrap text-sm font-semibold text-primary">{section.title}</h3>
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
              </div>
            )}
            {section.note && <p className="-mt-2 mb-4 text-xs leading-5 text-muted">{section.note}</p>}
            <div className="grid items-start gap-4 sm:grid-cols-2">
              {section.fields.map((field) => (
                <div key={field.name} className={field.half ? 'min-w-0' : 'min-w-0 sm:col-span-2'}>
                  <Field
                    field={field}
                    value={values[field.name]}
                    record={record}
                    error={errors[field.name]}
                    onChange={(value) => update(field, value)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Stays in reach at the bottom of a long form. */}
      <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-7 border-t border-line bg-raised px-5 py-4 sm:-mx-6 sm:px-6">
        <Alert tone="error" className="mb-3">{error?.message}</Alert>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {problems > 0 ? (
            <p className="text-sm font-medium text-danger" role="alert">
              {problems === 1 ? '1 field needs attention.' : `${problems} fields need attention.`}
            </p>
          ) : (
            <p className="text-xs text-muted">
              <span className="text-primary">*</span> Required
            </p>
          )}
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={onCancel}>Cancel</Button>
            <Button type="submit" icon="check" loading={loading}>{submitLabel}</Button>
          </div>
        </div>
      </div>
    </form>
  )
}
