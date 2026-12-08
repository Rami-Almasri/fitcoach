import { Box, FormHelperText, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { Controller } from 'react-hook-form'
import { ICONS, ICON_NAMES } from '../lib/meta'

/** RHF-bound grid picker over the curated icon names. Stores the snake_case name. */
export default function IconPicker({ name, control, label, color }) {
  const theme = useTheme()
  const c = color || theme.fc.brand.primary
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Box>
          {label && (
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }} id={`${name}-label`}>
              {label}
            </Typography>
          )}
          <Box role="radiogroup" aria-labelledby={`${name}-label`} sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))', gap: 0.75 }}>
            {ICON_NAMES.map((key) => {
              const Icon = ICONS[key]
              const selected = field.value === key
              return (
                <Tooltip key={key} title={key.replace(/_/g, ' ')}>
                  <IconButton
                    role="radio"
                    aria-checked={selected}
                    aria-label={key.replace(/_/g, ' ')}
                    onClick={() => field.onChange(key)}
                    sx={{
                      borderRadius: 2,
                      border: `1px solid ${selected ? c : theme.fc.border}`,
                      bgcolor: selected ? alpha(c, 0.16) : 'transparent',
                      color: selected ? c : 'text.secondary',
                    }}
                  >
                    <Icon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )
            })}
          </Box>
          {fieldState.error && <FormHelperText error>{fieldState.error.message}</FormHelperText>}
        </Box>
      )}
    />
  )
}
