import { useState } from 'react'
import { IconButton, InputAdornment, LinearProgress, Box, Typography } from '@mui/material'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import { useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import FormTextField from './FormTextField'
import { useFieldControl } from './shared'

function score(pw = '') {
  let s = 0
  if (pw.length >= 8) s += 1
  if (pw.length >= 12) s += 1
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1
  if (/\d/.test(pw)) s += 1
  if (/[^A-Za-z0-9]/.test(pw)) s += 1
  return Math.min(4, s)
}

function Strength({ name, control }) {
  const { t } = useTranslation()
  const value = useWatch({ control, name }) || ''
  if (!value) return null
  const s = score(value)
  const colors = ['error', 'error', 'warning', 'info', 'success']
  return (
    <Box sx={{ mt: 1 }}>
      <LinearProgress variant="determinate" value={(s / 4) * 100} color={colors[s]} sx={{ height: 4 }} />
      <Typography variant="caption" color="text.secondary">
        {t(`form.passwordStrength.${s}`)}
      </Typography>
    </Box>
  )
}

/**
 * Password field with show/hide toggle and optional strength meter.
 * @param {{ name: string, control?: object, showStrength?: boolean } & object} props  Other props → FormTextField.
 */
export default function FormPasswordField({ name, control, showStrength = false, ...rest }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  const [visible, setVisible] = useState(false)
  return (
    <Box>
      <FormTextField
        name={name}
        control={c}
        type={visible ? 'text' : 'password'}
        {...rest}
        slotProps={{
          htmlInput: { dir: 'ltr' },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setVisible((v) => !v)} aria-label={visible ? t('form.hidePassword') : t('form.showPassword')} edge="end">
                  {visible ? <VisibilityOffRoundedIcon fontSize="small" /> : <VisibilityRoundedIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
      {showStrength && <Strength name={name} control={c} />}
    </Box>
  )
}
