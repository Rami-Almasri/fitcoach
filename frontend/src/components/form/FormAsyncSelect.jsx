import { Controller } from 'react-hook-form'
import AsyncAutocomplete from '../inputs/AsyncAutocomplete'
import { useFieldControl, useRules } from './shared'

/**
 * RHF-bound debounced server-search select. Never loads the full list.
 *
 * The form value is the option *object* `{ value, label }` (or an array when `multiple`) so the
 * label survives without refetching. Convert on submit: `data.coach_id = data.coach?.value`.
 * Set `valueAsId` to store only the id(s) instead (then pass `initialOptions` for edit forms so labels show).
 *
 * @example
 * <FormAsyncSelect name="coach" label={t('fields.coach')} fetcher={(search) => coachesApi.list({ search, per_page: 20 })} />
 *
 * @param {{ name: string, control?: object, fetcher: (search: string, ctx) => Promise<any>, mapOption?: (row) => {value, label},
 *   multiple?: boolean, valueAsId?: boolean, initialOptions?: {value, label}[], queryKey?: unknown[], label?: string,
 *   placeholder?: string, required?: boolean, rules?: object, helperText?: React.ReactNode, minChars?: number }} props
 */
export default function FormAsyncSelect({ name, control, rules, required, helperText, valueAsId = false, initialOptions = [], multiple = false, queryKey, ...rest }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const find = (id) => initialOptions.find((o) => String(o.value) === String(id)) || { value: id, label: `#${id}` }
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => {
        let value = field.value
        if (valueAsId) value = multiple ? (field.value || []).map(find) : field.value !== null && field.value !== undefined && field.value !== '' ? find(field.value) : null
        return (
          <AsyncAutocomplete
            {...rest}
            queryKey={queryKey || ['form-async', name]}
            multiple={multiple}
            name={field.name}
            inputRef={field.ref}
            onBlur={field.onBlur}
            value={value}
            onChange={(v) => {
              if (!valueAsId) return field.onChange(v)
              field.onChange(multiple ? (v || []).map((o) => o.value) : (v?.value ?? null))
            }}
            required={required}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message || helperText}
          />
        )
      }}
    />
  )
}
