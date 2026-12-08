import { Box, FormControlLabel, FormHelperText, Switch, Typography } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useFieldControl } from './shared'

/**
 * RHF-bound switch (boolean value) with label and optional description.
 * @param {{ name: string, control?: object, label: React.ReactNode, description?: React.ReactNode, disabled?: boolean, rules?: object }} props
 */
export default function FormSwitch({ name, control, label, description, disabled, rules, sx }) {
  const c = useFieldControl(control)
  return (
    <Controller
      name={name}
      control={c}
      rules={rules}
      render={({ field, fieldState }) => (
        <Box sx={sx}>
          <FormControlLabel
            sx={{ alignItems: description ? 'flex-start' : 'center', m: 0, gap: 1, width: '100%', justifyContent: 'space-between', flexDirection: 'row-reverse' }}
            control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} onBlur={field.onBlur} inputRef={field.ref} disabled={disabled} sx={{ m: 0, mt: description ? 0.25 : 0, flexShrink: 0 }} />}
            label={
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {label}
                </Typography>
                {description && (
                  <Typography variant="caption" color="text.secondary" component="div">
                    {description}
                  </Typography>
                )}
              </Box>
            }
          />
          {fieldState.error && <FormHelperText error>{fieldState.error.message}</FormHelperText>}
        </Box>
      )}
    />
  )
}
