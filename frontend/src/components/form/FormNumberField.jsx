import { InputAdornment, TextField } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useFieldControl, useRules } from './shared'

/**
 * RHF-bound numeric field. Stores a Number (or null when empty).
 * @param {{ name: string, control?: object, rules?: object, required?: boolean, label?: React.ReactNode,
 *   unit?: React.ReactNode, min?: number, max?: number, step?: number|'any', helperText?: React.ReactNode }} props
 *   `unit` renders an end adornment ("kg", "min", "%").
 */
export default function FormNumberField({ name, control, rules, required, unit, min, max, step = 'any', helperText, ...rest }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          name={field.name}
          onBlur={field.onBlur}
          inputRef={field.ref}
          type="number"
          value={field.value ?? ''}
          onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
          required={required}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
          slotProps={{
            htmlInput: { min, max, step, inputMode: 'decimal', className: 'fc-num' },
            input: unit ? { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> } : undefined,
          }}
        />
      )}
    />
  )
}
