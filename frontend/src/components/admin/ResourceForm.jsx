import { useState } from 'react'
import { slugify } from '../../utils/format.js'
import { toPayload, toValues, validate, visibleFields } from '../../utils/resourceForm.js'
import Button from '../common/Button.jsx'
import { Alert } from '../feedback/States.jsx'
import { CheckboxField, SelectField, TextAreaField, TextField } from '../forms/Fields.jsx'
import OptionsEditor from '../forms/OptionsEditor.jsx'
import TagInput from '../forms/TagInput.jsx'

function Field({ field, value, record, error, onChange }) {
  const common = { label: field.label, hint: field.hint, error, required: field.required }

  if (field.type === 'options') return <OptionsEditor options={value} onChange={onChange} error={error} />
  if (field.type === 'tags') {
    return <TagInput {...common} values={value} onChange={onChange} placeholder={field.placeholder} />
  }
  if (field.type === 'checkbox') return <CheckboxField label={field.label} checked={value} onChange={onChange} />

  const change = (event) => onChange(event.target.value)
  if (field.type === 'textarea') {
    return <TextAreaField {...common} value={value} onChange={change} maxLength={field.maxLength} />
  }
  if (field.type === 'select') {
    const options = typeof field.options === 'function' ? field.options(record) : field.options
    return <SelectField {...common} value={value} onChange={change} options={options} placeholder={field.placeholder} />
  }
  return (
    <TextField
      {...common}
      // Addresses are checked by validate(), which gives a clearer message.
      type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'}
      inputMode={field.type === 'url' ? 'url' : undefined}
      min={field.min}
      max={field.max}
      maxLength={field.maxLength}
      placeholder={field.placeholder}
      value={value}
      onChange={change}
    />
  )
}

/** `record` is null when creating. `onSubmit(body)` sends the request. */
export default function ResourceForm({ fields, record, transform, submitLabel, loading, error, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toValues(fields, record))
  const [errors, setErrors] = useState({})
  // While creating, the slug follows the name until the admin types their own.
  const [slugEdited, setSlugEdited] = useState(Boolean(record))

  function update(field, value) {
    const next = { ...values, [field.name]: value }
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
    if (Object.keys(found).length) return
    const body = toPayload(fields, values, record)
    onSubmit(transform ? transform(body, record) : body)
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleFields(fields, values).map((field) => (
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
      <Alert tone="error" className="mt-4">{error?.message}</Alert>
      {Object.values(errors).some(Boolean) && (
        <p className="mt-3 text-sm text-danger" role="alert">Check the highlighted fields.</p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={loading}>{submitLabel}</Button>
      </div>
    </form>
  )
}
