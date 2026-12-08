import { useMemo, useState } from 'react'
import { Box, Grid2 as Grid, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import CompareRoundedIcon from '@mui/icons-material/CompareRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import useFormat from '../../../hooks/useFormat'
import BeforeAfterSlider from './BeforeAfterSlider'
import { poseLabel } from './poses'
import '../i18n'

/** Before/after comparison (slider or side by side) with weight delta and days between. `photos` = loaded list. */
export default function ComparePanel({ api, photos }) {
  const { t } = useTranslation()
  const { formatDate, formatWeight } = useFormat()
  const [mode, setMode] = useState('slider')
  const sorted = useMemo(() => [...photos].sort((a, b) => a.taken_on.localeCompare(b.taken_on)), [photos])
  const [beforeId, setBeforeId] = useState('')
  const [afterId, setAfterId] = useState('')
  const defBefore = sorted[0]?.id
  const defAfter = sorted[sorted.length - 1]?.id
  const b = Number(beforeId || defBefore)
  const a = Number(afterId || defAfter)

  const cmp = useQuery({
    queryKey: ['progress', 'photos', 'compare', api.key, b, a],
    queryFn: () => api.compare({ before_id: b, after_id: a }),
    enabled: sorted.length > 1 && Boolean(b) && Boolean(a) && b !== a,
  })

  if (sorted.length < 2) {
    return <SectionCard variant="sunken"><EmptyState compact icon={<CompareRoundedIcon />} title={t('progress.photos.compareNeedTwo')} description={t('progress.photos.compareNeedTwoText')} /></SectionCard>
  }
  const opt = (p) => `${formatDate(p.taken_on)} · ${poseLabel(t, p)}`
  const picker = (label, value, onChange) => (
    <TextField select size="small" fullWidth label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {sorted.map((p) => <MenuItem key={p.id} value={p.id}>{opt(p)}</MenuItem>)}
    </TextField>
  )
  const d = cmp.data
  return (
    <SectionCard
      title={t('progress.photos.compare')}
      action={
        <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, v) => v && setMode(v)} aria-label={t('progress.photos.compareMode')}>
          <ToggleButton value="slider">{t('progress.photos.slider')}</ToggleButton>
          <ToggleButton value="side">{t('progress.photos.sideBySide')}</ToggleButton>
        </ToggleButtonGroup>
      }
    >
      <Stack spacing={2} sx={{ mt: 2 }}>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 6 }}>{picker(t('progress.photos.before'), b || '', setBeforeId)}</Grid>
          <Grid size={{ xs: 6 }}>{picker(t('progress.photos.after'), a || '', setAfterId)}</Grid>
        </Grid>
        {b === a ? (
          <Typography variant="body2" color="text.secondary">{t('progress.photos.pickDifferent')}</Typography>
        ) : cmp.isError ? (
          <ErrorState error={cmp.error} onRetry={() => cmp.refetch()} compact />
        ) : d?.before && d?.after ? (
          <>
            <Box sx={{ maxWidth: 520, mx: 'auto', width: '100%' }}>
              {mode === 'slider' ? (
                <BeforeAfterSlider before={d.before} after={d.after} />
              ) : (
                <Grid container spacing={1}>
                  {[d.before, d.after].map((p, i) => (
                    <Grid key={p.id} size={{ xs: 6 }}>
                      <Box component="img" src={p.url} alt={t(i ? 'progress.photos.after' : 'progress.photos.before')} sx={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 3, display: 'block' }} />
                      <Typography variant="caption" color="text.secondary">{formatDate(p.taken_on)}</Typography>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
            <Stack direction="row" spacing={3} justifyContent="center" flexWrap="wrap" useFlexGap>
              <Fact label={t('progress.photos.daysBetween')} value={d.days_between != null ? t('progress.photos.days', { count: d.days_between }) : '—'} />
              <Fact label={t('progress.photos.weightDelta')} value={d.weight_delta_kg != null ? formatWeight(d.weight_delta_kg, 'kg', { signDisplay: 'exceptZero' }) : '—'} />
            </Stack>
          </>
        ) : null}
      </Stack>
    </SectionCard>
  )
}

function Fact({ label, value }) {
  return (
    <Box sx={{ textAlign: 'center' }}>
      <Typography variant="eyebrow" color="text.secondary">{label}</Typography>
      <Typography variant="h4" className="fc-num">{value}</Typography>
    </Box>
  )
}
