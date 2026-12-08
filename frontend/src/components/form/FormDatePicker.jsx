import { Stack } from '@mui/material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker'
import { Controller } from 'react-hook-form'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useFieldControl, useRules } from './shared'

const toDayjs = (v) => (v ? dayjs(v) : null)

/**
 * RHF-bound date (or date-time) picker. Stores a string: 'YYYY-MM-DD' (date) or ISO 8601 (withTime).
 * @param {{ name: string, control?: object, label?: React.ReactNode, required?: boolean, rules?: object, withTime?: boolean,
 *   minDate?: string, maxDate?: string, disablePast?: boolean, disableFuture?: boolean, helperText?: React.ReactNode, size?: 'small'|'medium' }} props
 */
export default function FormDatePicker({ name, control, label, required, rules, withTime = false, minDate, maxDate, helperText, size, ...rest }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const Picker = withTime ? DateTimePicker : DatePicker
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => (
        <Picker
          {...rest}
          label={label}
          value={toDayjs(field.value)}
          minDate={toDayjs(minDate) || undefined}
          maxDate={toDayjs(maxDate) || undefined}
          onChange={(d) => field.onChange(d && d.isValid() ? (withTime ? d.toISOString() : d.format('YYYY-MM-DD')) : null)}
          inputRef={field.ref}
          slotProps={{
            textField: { fullWidth: true, size, required, onBlur: field.onBlur, error: Boolean(fieldState.error), helperText: fieldState.error?.message || helperText },
            field: { clearable: !required },
          }}
        />
      )}
    />
  )
}

/**
 * Two date pickers bound to `${name}.from` / `${name}.to` (value shape `{ from, to }`), with to ≥ from validation.
 * @param {{ name: string, control?: object, label?: string, required?: boolean }} props
 */
export function FormDateRange({ name, control, label, required }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  return (
    <Controller
      name={`${name}.from`}
      control={c}
      render={({ field: fromField }) => (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <FormDatePicker name={`${name}.from`} control={c} label={label ? `${label} · ${t('common.from')}` : t('common.from')} required={required} />
          <FormDatePicker
            name={`${name}.to`}
            control={c}
            label={t('common.to')}
            required={required}
            minDate={fromField.value || undefined}
            rules={{ validate: (v) => !v || !fromField.value || v >= fromField.value || t('form.endBeforeStart') }}
          />
        </Stack>
      )}
    />
  )
}
