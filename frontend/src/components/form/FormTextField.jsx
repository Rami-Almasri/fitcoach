import { TextField } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useFieldControl, useRules } from './shared'

/**
 * RHF-bound text field. All MUI TextField props pass through (multiline, type, slotProps…).
 * @param {{ name: string, control?: object, rules?: object, required?: boolean, label?: React.ReactNode, helperText?: React.ReactNode } & import('@mui/material').TextFieldProps} props
 */
export default function FormTextField({ name, control, rules, required, helperText, ...rest }) {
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
          {...field}
          value={field.value ?? ''}
          inputRef={field.ref}
          required={required}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
        />
      )}
    />
  )
}
