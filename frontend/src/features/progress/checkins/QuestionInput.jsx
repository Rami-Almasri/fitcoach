import { Box, Button, Chip, FormControlLabel, FormHelperText, IconButton, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, Checkbox, alpha, useTheme } from '@mui/material'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded'
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/** Player-facing renderer for one check-in question (used by the fill page and the builder preview). */
export default function QuestionInput({ q, value, onChange, error }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const min = q.min ?? (q.type === 'scale' ? 1 : q.type === 'rating' ? 1 : undefined)
  const max = q.max ?? (q.type === 'scale' ? 10 : q.type === 'rating' ? 5 : undefined)
  const options = q.options || []
  const preview = useMemo(() => (value instanceof File ? URL.createObjectURL(value) : null), [value])

  let control = null
  switch (q.type) {
    case 'text':
      control = <TextField fullWidth value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} inputProps={{ 'aria-label': q.label }} />
      break
    case 'textarea':
      control = <TextField fullWidth multiline minRows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} inputProps={{ 'aria-label': q.label }} />
      break
    case 'number':
      control = <TextField type="number" fullWidth value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} inputProps={{ min, max, step: 'any', inputMode: 'decimal', 'aria-label': q.label }} />
      break
    case 'date':
      control = <TextField type="date" fullWidth value={value ?? ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} InputLabelProps={{ shrink: true }} inputProps={{ 'aria-label': q.label }} />
      break
    case 'rating': {
      const n = Number(max) || 5
      control = (
        <Stack direction="row" spacing={0.25} role="radiogroup" aria-label={q.label}>
          {Array.from({ length: n }, (_, i) => i + 1).map((i) => (
            <IconButton key={i} role="radio" aria-checked={Number(value) === i} aria-label={String(i)} onClick={() => onChange(Number(value) === i ? null : i)} sx={{ color: Number(value) >= i ? 'warning.main' : 'text.disabled' }}>
              {Number(value) >= i ? <StarRoundedIcon sx={{ fontSize: 34 }} /> : <StarBorderRoundedIcon sx={{ fontSize: 34 }} />}
            </IconButton>
          ))}
        </Stack>
      )
      break
    }
    case 'scale': {
      const lo = Number(min ?? 1)
      const hi = Number(max ?? 10)
      control = (
        <Box role="radiogroup" aria-label={q.label} sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(hi - lo + 1, 10)}, minmax(0, 1fr))`, gap: 0.75 }}>
          {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((i) => {
            const on = Number(value) === i
            return (
              <Box key={i} component="button" type="button" role="radio" aria-checked={on} onClick={() => onChange(on ? null : i)}
                sx={{ font: 'inherit', fontWeight: 700, cursor: 'pointer', py: 1.1, borderRadius: 2.5, color: on ? 'primary.contrastText' : 'text.primary', bgcolor: on ? 'primary.main' : alpha(theme.palette.text.primary, 0.06), border: `1px solid ${on ? 'transparent' : theme.fc.border}`, '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' } }}>
                {i}
              </Box>
            )
          })}
        </Box>
      )
      break
    }
    case 'yes_no':
      control = (
        <ToggleButtonGroup exclusive value={value === true ? 'yes' : value === false ? 'no' : null} onChange={(_, v) => v && onChange(v === 'yes')} aria-label={q.label}>
          <ToggleButton value="yes" color="success" sx={{ px: 4 }}>{t('progress.checkins.yes')}</ToggleButton>
          <ToggleButton value="no" color="error" sx={{ px: 4 }}>{t('progress.checkins.no')}</ToggleButton>
        </ToggleButtonGroup>
      )
      break
    case 'select':
      control = (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" role="radiogroup" aria-label={q.label}>
          {options.map((o) => <Chip key={o.value} label={o.label} role="radio" aria-checked={value === o.value} onClick={() => onChange(value === o.value ? null : o.value)} color={value === o.value ? 'primary' : 'default'} variant={value === o.value ? 'filled' : 'outlined'} sx={{ height: 40, fontWeight: 600 }} />)}
        </Stack>
      )
      break
    case 'multiselect': {
      const cur = Array.isArray(value) ? value : []
      control = (
        <Stack role="group" aria-label={q.label}>
          {options.map((o) => (
            <FormControlLabel key={o.value} label={o.label} control={<Checkbox checked={cur.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...cur, o.value] : cur.filter((x) => x !== o.value))} />} />
          ))}
        </Stack>
      )
      break
    }
    case 'photo':
      control = (
        <Stack spacing={1} alignItems="flex-start">
          {preview && (
            <Box sx={{ position: 'relative' }}>
              <Box component="img" src={preview} alt="" sx={{ maxWidth: 220, maxHeight: 280, borderRadius: 3, display: 'block' }} />
              <IconButton size="small" aria-label={t('common.delete')} onClick={() => onChange(null)} sx={{ position: 'absolute', top: 4, insetInlineEnd: 4, bgcolor: alpha('#000', 0.6), color: 'common.white' }}><CloseRoundedIcon fontSize="small" /></IconButton>
            </Box>
          )}
          <Button component="label" variant="outlined" startIcon={<AddPhotoAlternateRoundedIcon />}>
            {value ? t('progress.checkins.changePhoto') : t('progress.checkins.addPhoto')}
            <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f); e.target.value = '' }} />
          </Button>
        </Stack>
      )
      break
    default:
      control = null
  }

  return (
    <Box>
      <Typography variant="h5" component="h2" sx={{ mb: 0.5 }}>{q.label}{q.is_required && <Typography component="span" color="error.main" aria-hidden> *</Typography>}</Typography>
      {q.help_text && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{q.help_text}</Typography>}
      <Box sx={{ mt: 1.5 }}>{control}</Box>
      {error && <FormHelperText error>{error}</FormHelperText>}
    </Box>
  )
}

/** True when the answer counts as "given". */
export const hasAnswer = (v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0))
