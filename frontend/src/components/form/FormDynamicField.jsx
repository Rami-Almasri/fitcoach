import FormTextField from './FormTextField'
import FormNumberField from './FormNumberField'
import FormSelect, { FormMultiSelect } from './FormSelect'
import FormSwitch from './FormSwitch'
import FormDatePicker from './FormDatePicker'

/** Field types supported by FormDynamicField (technical constants — mirror the backend question/custom-field types). */
export const DYNAMIC_FIELD_TYPES = ['text', 'textarea', 'number', 'select', 'multiselect', 'boolean', 'date']

function normalizeOptions(options) {
  if (!Array.isArray(options)) return []
  return options.map((o) => (o && typeof o === 'object' ? { value: o.value ?? o.key ?? o.id, label: o.label ?? o.name ?? String(o.value) } : { value: o, label: String(o) }))
}

/**
 * Renders a field from a backend definition — used for custom fields and check-in questions.
 *
 * @param {{ definition: { key: string, type: 'text'|'textarea'|'number'|'select'|'multiselect'|'boolean'|'date', label: string,
 *   options?: (string|{value, label})[], required?: boolean, help?: string, placeholder?: string, unit?: string, min?: number, max?: number },
 *   namePrefix?: string, control?: object }} props
 *   The form value lives at `${namePrefix}.${definition.key}` (or just `key` without prefix).
 */
export default function FormDynamicField({ definition, namePrefix, control }) {
  const { key, type, label, required, help, placeholder, unit, min, max } = definition || {}
  if (!key) return null
  const name = namePrefix ? `${namePrefix}.${key}` : key
  const common = { name, control, label, required: Boolean(required), helperText: help }
  switch (type) {
    case 'textarea':
      return <FormTextField {...common} multiline minRows={3} placeholder={placeholder} />
    case 'number':
      return <FormNumberField {...common} unit={unit} min={min} max={max} placeholder={placeholder} />
    case 'select':
      return <FormSelect {...common} options={normalizeOptions(definition.options)} allowEmpty={!required} />
    case 'multiselect':
      return <FormMultiSelect {...common} options={normalizeOptions(definition.options)} />
    case 'boolean':
      return <FormSwitch name={name} control={control} label={label} description={help} />
    case 'date':
      return <FormDatePicker {...common} />
    case 'text':
    default:
      return <FormTextField {...common} placeholder={placeholder} />
  }
}
