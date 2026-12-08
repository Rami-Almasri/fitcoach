import { memo } from 'react'
import { Box, ButtonBase, CircularProgress, InputBase, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded'
import { SET_TYPE_COLORS } from '../units'

/** Big numeric input tuned for gym use (large tap target, numeric keypad, LTR digits). */
function NumInput({ value, onChange, label, disabled, step = 'any', width = 76, suffix }) {
  const theme = useTheme()
  return (
    <Box sx={{ position: 'relative' }}>
      <InputBase
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value.replace(',', '.'))}
        disabled={disabled}
        inputProps={{ inputMode: 'decimal', step, 'aria-label': label, dir: 'ltr', style: { textAlign: 'center' } }}
        sx={{
          width,
          height: 48,
          px: 1,
          borderRadius: 2.5,
          fontSize: '1.15rem',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          bgcolor: alpha(theme.palette.text.primary, disabled ? 0.03 : 0.06),
          border: `1px solid ${alpha(theme.palette.text.primary, 0.08)}`,
          transition: 'border-color .15s, background-color .15s',
          '&.Mui-focused': { borderColor: theme.palette.primary.main, bgcolor: alpha(theme.palette.primary.main, 0.08) },
        }}
      />
      {suffix ? (
        <Typography variant="caption" color="text.secondary" sx={{ position: 'absolute', bottom: -16, insetInline: 0, textAlign: 'center' }}>{suffix}</Typography>
      ) : null}
    </Box>
  )
}

/**
 * One loggable set. `fields` decides which inputs show (from the exercise tracking type).
 * state: 'idle' | 'saving' | 'done' | 'error'
 */
function SetRow({ index, row, fields, unit, distanceUnit, targetText, previousText, onChange, onComplete }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const done = row.state === 'done'
  const saving = row.state === 'saving'
  const failed = row.state === 'error'
  const typeColor = SET_TYPE_COLORS[row.set_type] || null
  const accent = done ? theme.palette.success.main : theme.palette.primary.main

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.25}
      sx={{
        p: 1.25,
        pb: 2.5,
        borderRadius: 3,
        bgcolor: done ? alpha(theme.palette.success.main, 0.08) : 'transparent',
        border: `1px solid ${done ? alpha(theme.palette.success.main, 0.3) : theme.palette.divider}`,
        transition: 'background-color .2s, border-color .2s',
      }}
    >
      <Box sx={{ width: 34, textAlign: 'center', flexShrink: 0 }}>
        <Typography variant="stat" sx={{ fontSize: '1.25rem', color: typeColor || 'text.primary' }}>{index + 1}</Typography>
        {row.set_type && row.set_type !== 'working' ? (
          <Typography variant="caption" sx={{ display: 'block', color: typeColor || 'text.secondary', fontWeight: 700, lineHeight: 1, fontSize: 10 }}>
            {t(`training.setType.${row.set_type}`, { defaultValue: row.set_type })}
          </Typography>
        ) : null}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" noWrap display="block" dir="auto">
          {targetText ? `${t('training.session.target')}: ${targetText}` : previousText ? `${t('training.session.previous')}: ${previousText}` : ' '}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: 'wrap', rowGap: 2.5 }}>
          {fields.includes('weight_kg') && (
            <NumInput value={row.weight} onChange={(v) => onChange({ weight: v })} label={t('training.session.weight')} suffix={unit} disabled={saving} />
          )}
          {fields.includes('reps') && (
            <NumInput value={row.reps} onChange={(v) => onChange({ reps: v })} label={t('training.session.reps')} suffix={t('training.session.reps')} disabled={saving} width={64} />
          )}
          {fields.includes('duration_seconds') && (
            <NumInput value={row.duration} onChange={(v) => onChange({ duration: v })} label={t('training.session.duration')} suffix="sec" disabled={saving} width={76} />
          )}
          {fields.includes('distance_m') && (
            <NumInput value={row.distance} onChange={(v) => onChange({ distance: v })} label={t('training.session.distance')} suffix={distanceUnit === 'mi' ? 'mi' : 'km'} disabled={saving} />
          )}
          {fields.includes('rpe') && (
            <NumInput value={row.rpe} onChange={(v) => onChange({ rpe: v })} label={t('training.session.rpe')} suffix={t('training.session.rpe')} disabled={saving} width={56} />
          )}
        </Stack>
      </Box>
      <ButtonBase
        onClick={onComplete}
        disabled={saving}
        aria-label={failed ? t('training.session.saveFailed') : t('training.session.completeSet')}
        sx={{
          width: 52,
          height: 52,
          flexShrink: 0,
          borderRadius: '50%',
          color: done ? theme.palette.success.contrastText : failed ? theme.palette.error.main : accent,
          bgcolor: done ? theme.palette.success.main : alpha(failed ? theme.palette.error.main : accent, 0.12),
          border: `2px solid ${done ? theme.palette.success.main : alpha(failed ? theme.palette.error.main : accent, 0.5)}`,
          transition: 'transform .12s, background-color .2s',
          '&:active': { transform: 'scale(0.92)' },
          '&:focus-visible': { outline: `3px solid ${alpha(accent, 0.5)}`, outlineOffset: 2 },
        }}
      >
        {saving ? <CircularProgress size={22} color="inherit" /> : failed ? <ReplayRoundedIcon /> : <CheckRoundedIcon sx={{ fontSize: 28 }} />}
      </ButtonBase>
    </Stack>
  )
}

export default memo(SetRow)
