/*
 * Turns a list of field definitions into form values, validation messages and
 * a request body for the admin create and edit dialogs.
 */
import { idOf, slugify } from './format.js'
import { isEmail } from './validators.js'

const emptyValue = (field) => {
  if (field.default !== undefined) return field.default
  if (field.type === 'tags') return []
  if (field.type === 'checkbox') return false
  if (field.type === 'options') return [newOption(), newOption()]
  return ''
}

export const newOption = () => ({ key: crypto.randomUUID(), label: '', value: '', score: 0 })

export function toValues(fields, record) {
  return Object.fromEntries(
    fields.map((field) => {
      if (!record) return [field.name, emptyValue(field)]
      let value = field.from ? field.from(record) : record[field.name]
      if (field.parent) value = idOf(value)
      if (field.type === 'options') {
        value = value?.length ? value.map((option) => ({ ...option, key: crypto.randomUUID() })) : emptyValue(field)
      }
      return [field.name, value ?? emptyValue(field)]
    }),
  )
}

const optionValue = (option) => String(option.value || '').trim() || slugify(option.label)

const visible = (field, values) => !field.when || field.when(values)
export const visibleFields = (fields, values) => fields.filter((field) => visible(field, values))

const hasStored = (field, record) => {
  const value = field.from ? field.from(record) : record?.[field.name]
  return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== ''
}

export function validate(fields, values, record) {
  const errors = {}
  for (const field of visibleFields(fields, values)) {
    const value = values[field.name]
    const text = typeof value === 'string' ? value.trim() : value

    if (field.type === 'options') {
      const labels = value.map((option) => option.label.trim())
      const codes = value.map(optionValue)
      if (value.length < 2 || labels.some((label) => !label)) errors[field.name] = 'Give at least two options, each with a label.'
      else if (codes.some((code) => !code)) errors[field.name] = 'Give a value for any label without letters or numbers.'
      else if (new Set(codes).size !== codes.length) errors[field.name] = 'Each option needs a different value.'
      else if (value.some((option) => !(Number(option.score) >= 0))) errors[field.name] = 'Scores cannot be negative.'
      continue
    }
    const empty = Array.isArray(text) ? text.length === 0 : text === ''
    if (field.required && empty) errors[field.name] = `${field.label} is required.`
    else if (empty && field.cannotClear && record && hasStored(field, record)) {
      errors[field.name] = `${field.label} can be changed but not removed.`
    } else if (empty) continue
    else if (field.type === 'email' && !isEmail(text)) errors[field.name] = 'Enter a full email address.'
    else if ((field.type === 'url' || field.type === 'image') && !/^https?:\/\/\S+$/i.test(text)) errors[field.name] = 'Start the address with http:// or https://.'
    else if (field.type === 'number') {
      const number = Number(text)
      if (!Number.isInteger(number)) errors[field.name] = 'Enter a whole number.'
      else if (field.min !== undefined && number < field.min) errors[field.name] = `Use ${field.min} or more.`
      else if (field.max !== undefined && number > field.max) errors[field.name] = `Use ${field.max} or less.`
    } else if (field.minLength && text.length < field.minLength) {
      errors[field.name] = `Use at least ${field.minLength} characters.`
    }
  }
  return errors
}

/**
 * New records omit empty fields so backend defaults apply. Edits send a field
 * that was emptied as null, an empty list or the field's `clearWith` value, and
 * leave out fields that were already empty.
 */
export function toPayload(fields, values, record) {
  const payload = {}
  for (const field of visibleFields(fields, values)) {
    let value = values[field.name]
    if (field.editOnly && !record) continue

    if (field.type === 'options') {
      value = value.map((option) => ({
        label: option.label.trim(),
        value: optionValue(option),
        score: Number(option.score) || 0,
      }))
    } else if (typeof value === 'string') {
      value = value.trim()
      if (field.type === 'number') value = value === '' ? '' : Number(value)
    }

    // A parent is checked for being active, so it is only sent when it changes.
    if (field.parent && record && value === idOf(field.from ? field.from(record) : record[field.name])) continue

    const empty = value === '' || (Array.isArray(value) && value.length === 0)
    if (empty) {
      if (!record || !hasStored(field, record)) continue
      value = field.clearWith ?? (field.type === 'tags' ? [] : null)
    }
    payload[field.name] = value
  }
  return payload
}
