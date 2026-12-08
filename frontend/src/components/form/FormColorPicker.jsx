import { Box, InputAdornment, TextField } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { isHexColor } from '../../utils/color'
import { useFieldControl, useRules } from './shared'

/**
 * RHF-bound hex color input with native swatch picker. Validates #rgb/#rrggbb.
 * @param {{ name: string, control?: object, label?: React.ReactNode, required?: boolean, rules?: object, helperText?: React.ReactNode }} props
 */
export default function FormColorPicker({ name, control, label, required, rules, helperText, ...rest }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  const r = useRules({ validate: (v) => !v || isHexColor(v) || t('form.invalidColor'), ...(rules || {}) }, required)
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          label={label}
          name={field.name}
          inputRef={field.ref}
          onBlur={field.onBlur}
          value={field.value ?? ''}
          onChange={(e) => field.onChange(e.target.value)}
          placeholder="#C8FF3D"
          required={required}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
          slotProps={{
            htmlInput: { dir: 'ltr', spellCheck: false, maxLength: 7 },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box
                    component="label"
                    aria-label={t('form.chooseColor')}
                    sx={{ position: 'relative', width: 26, height: 26, borderRadius: 1.5, border: 1, borderColor: 'divider', bgcolor: isHexColor(field.value) ? field.value : 'transparent', cursor: 'pointer', overflow: 'hidden', backgroundImage: isHexColor(field.value) ? 'none' : 'repeating-conic-gradient(#8884 0 25%, transparent 0 50%)', backgroundSize: '8px 8px' }}
                  >
                    <input
                      type="color"
                      value={isHexColor(field.value) && field.value.length === 7 ? field.value : '#000000'}
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                    />
                  </Box>
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  )
}
