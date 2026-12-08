import { Box, Button, Chip, IconButton, Stack, Switch, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import FormTextField from '../../../components/form/FormTextField'
import { SOCIAL_NETWORKS, WEEKDAYS } from './constants'

const timeField = (value, onChange, label, error) => (
  <TextField type="time" size="small" label={label} value={value || ''} onChange={(e) => onChange(e.target.value)} error={Boolean(error)} slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 300 } }} sx={{ width: 130 }} />
)

/** Weekly business-hours editor. Value: `{ mon: { closed, open, close }, … }`. */
export function BusinessHoursEditor({ name, control }) {
  const { t } = useTranslation()
  const theme = useTheme()
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, formState }) => {
        const v = field.value || {}
        const set = (day, patch) => field.onChange({ ...v, [day]: { ...v[day], ...patch } })
        const copyToAll = (day) => {
          const next = {}
          WEEKDAYS.forEach((d) => (next[d] = { ...v[day] }))
          field.onChange(next)
        }
        const errs = formState.errors?.[name] || {}
        return (
          <Stack spacing={1}>
            {WEEKDAYS.map((d) => {
              const day = v[d] || { closed: true }
              const err = errs?.[d]
              return (
                <Box key={d} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, p: 1.25, borderRadius: 2.5, border: `1px solid ${err ? theme.palette.error.main : theme.fc.border}`, bgcolor: day.closed ? theme.fc.surface.sunken : 'transparent' }}>
                  <Typography sx={{ width: 92, fontWeight: 700 }}>{t(`admin.days.${d}`)}</Typography>
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ width: 120 }}>
                    <Switch size="small" checked={!day.closed} onChange={(e) => set(d, { closed: !e.target.checked })} inputProps={{ 'aria-label': t('admin.hours.open') }} />
                    <Typography variant="body2" color={day.closed ? 'text.secondary' : 'success.main'} sx={{ fontWeight: 600 }}>
                      {day.closed ? t('admin.hours.closed') : t('admin.hours.open')}
                    </Typography>
                  </Stack>
                  {!day.closed && (
                    <Stack direction="row" spacing={1} alignItems="center">
                      {timeField(day.open, (val) => set(d, { open: val }), t('admin.hours.opens'), err?.open || err?.message)}
                      <Typography color="text.secondary">–</Typography>
                      {timeField(day.close, (val) => set(d, { close: val }), t('admin.hours.closes'), err?.close)}
                    </Stack>
                  )}
                  <Tooltip title={t('admin.hours.copyAll')}>
                    <IconButton size="small" onClick={() => copyToAll(d)} sx={{ marginInlineStart: 'auto' }} aria-label={t('admin.hours.copyAll')}>
                      <ContentCopyRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {(err?.message || err?.close?.message) && (
                    <Typography variant="caption" color="error" sx={{ width: '100%' }}>
                      {err?.message || err?.close?.message}
                    </Typography>
                  )}
                </Box>
              )
            })}
          </Stack>
        )
      }}
    />
  )
}

/** Weekly availability editor. Value: `{ mon: [["09:00","12:00"], …], … }`. */
export function AvailabilityEditor({ name, control }) {
  const { t } = useTranslation()
  const theme = useTheme()
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const v = field.value || {}
        const setDay = (d, slots) => {
          const next = { ...v }
          if (slots.length) next[d] = slots
          else delete next[d]
          field.onChange(next)
        }
        return (
          <Stack spacing={1}>
            {WEEKDAYS.map((d) => {
              const slots = v[d] || []
              return (
                <Box key={d} sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, p: 1.25, borderRadius: 2.5, border: `1px solid ${theme.fc.border}` }}>
                  <Typography sx={{ width: 92, fontWeight: 700, color: slots.length ? 'text.primary' : 'text.secondary' }}>{t(`admin.days.${d}`)}</Typography>
                  {slots.map((s, i) => (
                    <Stack key={i} direction="row" alignItems="center" spacing={0.5} sx={{ p: 0.5, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.06) }}>
                      {timeField(s[0], (val) => setDay(d, slots.map((x, j) => (j === i ? [val, x[1]] : x))), t('admin.hours.from'))}
                      {timeField(s[1], (val) => setDay(d, slots.map((x, j) => (j === i ? [x[0], val] : x))), t('admin.hours.to'))}
                      <IconButton size="small" onClick={() => setDay(d, slots.filter((_, j) => j !== i))} aria-label={t('common.remove')}>
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                  {!slots.length && (
                    <Typography variant="body2" color="text.disabled">
                      {t('admin.hours.unavailable')}
                    </Typography>
                  )}
                  <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => setDay(d, [...slots, ['09:00', '12:00']])} sx={{ marginInlineStart: 'auto' }} disabled={slots.length >= 12}>
                    {t('admin.hours.addSlot')}
                  </Button>
                </Box>
              )
            })}
          </Stack>
        )
      }}
    />
  )
}

/** Read-only availability heat strip (hours 5–23). */
export function AvailabilityView({ availability }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const hours = Array.from({ length: 18 }, (_, i) => i + 5)
  const toMin = (s) => {
    const [h, m] = String(s || '0:0').split(':').map(Number)
    return h * 60 + (m || 0)
  }
  const covered = (d, h) => (availability?.[d] || []).some(([a, b]) => toMin(a) < (h + 1) * 60 && toMin(b) > h * 60)
  const any = WEEKDAYS.some((d) => (availability?.[d] || []).length)
  if (!any) return <Typography variant="body2" color="text.secondary">{t('admin.coaches.noAvailability')}</Typography>
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: `56px repeat(${hours.length}, minmax(18px, 1fr))`, gap: '3px', minWidth: 460 }}>
        <Box />
        {hours.map((h) => (
          <Typography key={h} variant="caption" color="text.secondary" sx={{ textAlign: 'center', fontSize: '0.625rem' }} className="fc-num">
            {h % 3 === 0 ? h : ''}
          </Typography>
        ))}
        {WEEKDAYS.map((d) => [
          <Typography key={`${d}-l`} variant="caption" sx={{ fontWeight: 700, alignSelf: 'center' }}>
            {t(`admin.daysShort.${d}`)}
          </Typography>,
          ...hours.map((h) => (
            <Box key={`${d}-${h}`} title={`${t(`admin.days.${d}`)} ${h}:00`} sx={{ height: 18, borderRadius: 0.75, bgcolor: covered(d, h) ? theme.fc.brand.primary : theme.fc.surface.sunken, opacity: covered(d, h) ? 0.9 : 1 }} />
          )),
        ])}
      </Box>
      <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
        {WEEKDAYS.filter((d) => availability?.[d]?.length).map((d) => (
          <Chip key={d} size="small" variant="outlined" label={`${t(`admin.daysShort.${d}`)} · ${availability[d].map((s) => s.join('–')).join(', ')}`} />
        ))}
      </Stack>
    </Box>
  )
}

/** Social link inputs (`social_links.<network>`). */
export function SocialLinksFields({ control, name = 'social_links', networks = SOCIAL_NETWORKS }) {
  const { t } = useTranslation()
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
      {networks.map((n) => (
        <FormTextField key={n} control={control} name={`${name}.${n}`} label={t(`admin.social.${n}`)} placeholder={n === 'whatsapp' ? '+971…' : 'https://'} size="small" />
      ))}
    </Box>
  )
}
