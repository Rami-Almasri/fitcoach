import { useEffect, useState } from 'react'
import { Box, Button, Grid2 as Grid, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import ErrorState from '../../../components/feedback/ErrorState'
import LoadingState from '../../../components/feedback/LoadingState'
import { BarChartCard } from '../../../components/charts'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { playerRecoveryApi as api } from '../api'
import ReadinessRing from './ReadinessRing'
import RecoveryTrend from './RecoveryTrend'
import '../i18n'

const SCALES = ['sleep_quality', 'soreness', 'fatigue', 'stress', 'mood']
const METRICS = ['steps', 'sleep_minutes', 'resting_hr', 'active_minutes', 'calories_burned', 'distance_m', 'hrv']
const todayIso = () => new Date().toISOString().slice(0, 10)

function ScaleSlider({ name, value, onChange }) {
  const { t } = useTranslation()
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
        <Typography variant="body2" sx={{ fontWeight: 600 }} id={`rec-${name}`}>{t(`progress.recovery.scale.${name}`)}</Typography>
        <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{value ?? '—'}/5</Typography>
      </Stack>
      <Slider value={value ?? 3} min={1} max={5} step={1} marks onChange={(_, v) => onChange(v)} aria-labelledby={`rec-${name}`} sx={{ opacity: value == null ? 0.5 : 1 }} />
      <Stack direction="row" justifyContent="space-between"><Typography variant="caption" color="text.secondary">{t(`progress.recovery.low.${name}`)}</Typography><Typography variant="caption" color="text.secondary">{t(`progress.recovery.high.${name}`)}</Typography></Stack>
    </Box>
  )
}

/** Player recovery: readiness, daily check-in sliders (upsert today), trend, daily metrics. */
export default function PlayerRecoveryPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDate, formatNumber } = useFormat()
  const [form, setForm] = useState({ sleep_hours: '', sleep_quality: null, soreness: null, fatigue: null, stress: null, mood: null, notes: '' })
  const [metric, setMetric] = useState({ metric: 'steps', value: '', date: todayIso() })

  const trend = useQuery({ queryKey: ['progress', 'recovery', 'trend', 30], queryFn: () => api.trend({ days: 30 }) })
  const latest = useQuery({ queryKey: ['progress', 'recovery', 'latest'], queryFn: api.latest })
  const metrics = useQuery({ queryKey: ['progress', 'recovery', 'metrics'], queryFn: () => api.metrics({ metric: 'steps' }) })

  useEffect(() => {
    const row = latest.data?.data?.[0]
    if (row && row.log_date === todayIso()) setForm({ sleep_hours: row.sleep_hours ?? '', sleep_quality: row.sleep_quality, soreness: row.soreness, fatigue: row.fatigue, stress: row.stress, mood: row.mood, notes: row.notes || '' })
  }, [latest.data])

  const refresh = () => { qc.invalidateQueries({ queryKey: ['progress', 'recovery'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) }
  const save = useMutation({
    mutationFn: () => api.save({ sleep_hours: form.sleep_hours === '' ? null : Number(form.sleep_hours), ...Object.fromEntries(SCALES.map((k) => [k, form[k]])), notes: form.notes || null }),
    onSuccess: () => { toast.success(t('progress.recovery.saved')); refresh() },
    onError: (e) => toast.error(e),
  })
  const saveMetric = useMutation({
    mutationFn: () => api.saveMetric({ metric: metric.metric, value: Number(metric.value), date: metric.date }),
    onSuccess: () => { toast.success(t('progress.recovery.metricSaved')); setMetric((m) => ({ ...m, value: '' })); refresh() },
    onError: (e) => toast.error(e),
  })

  if (trend.isLoading) return <LoadingState />
  if (trend.isError) return <ErrorState error={trend.error} onRetry={() => trend.refetch()} />
  const stepSeries = (metrics.data?.series || []).find((s) => s.metric === 'steps')?.points || []

  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.recovery.title')} subtitle={t('progress.recovery.subtitle')} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2.5}>
            <SectionCard variant="hero"><ReadinessRing today={trend.data?.today} /></SectionCard>
            <SectionCard title={t('progress.recovery.metrics')} subtitle={t('progress.recovery.metricsHint')}>
              <Stack spacing={1.5} sx={{ mt: 2 }}>
                <Stack direction="row" spacing={1.5}>
                  <TextField select size="small" fullWidth label={t('progress.recovery.metric')} value={metric.metric} onChange={(e) => setMetric({ ...metric, metric: e.target.value })}>
                    {METRICS.map((m) => <MenuItem key={m} value={m}>{t(`progress.recovery.metricName.${m}`)}</MenuItem>)}
                  </TextField>
                  <TextField size="small" fullWidth type="number" label={t('progress.recovery.value')} value={metric.value} onChange={(e) => setMetric({ ...metric, value: e.target.value })} inputProps={{ min: 0 }} />
                </Stack>
                <TextField size="small" type="date" label={t('progress.measurements.date')} value={metric.date} onChange={(e) => setMetric({ ...metric, date: e.target.value })} InputLabelProps={{ shrink: true }} inputProps={{ max: todayIso() }} />
                <Button variant="outlined" disabled={metric.value === '' || saveMetric.isPending} onClick={() => saveMetric.mutate()}>{t('progress.recovery.logMetric')}</Button>
              </Stack>
            </SectionCard>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <SectionCard title={t('progress.recovery.checkIn')} subtitle={formatDate(new Date(), { dateStyle: 'full' })}>
            <Stack spacing={2.5} sx={{ mt: 2 }} component="form" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
              <TextField type="number" size="small" label={t('progress.recovery.sleepHours')} value={form.sleep_hours} onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })} inputProps={{ min: 0, max: 24, step: 0.1 }} sx={{ maxWidth: 220 }} />
              {SCALES.map((k) => <ScaleSlider key={k} name={k} value={form[k]} onChange={(v) => setForm({ ...form, [k]: v })} />)}
              <TextField multiline minRows={2} label={t('progress.measurements.note')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} inputProps={{ maxLength: 1000 }} />
              <Button type="submit" variant="contained" size="large" disabled={save.isPending}>{t('progress.recovery.save')}</Button>
            </Stack>
          </SectionCard>
        </Grid>
      </Grid>
      <RecoveryTrend api={api} queryKey={['progress', 'recovery']} />
      {stepSeries.length > 0 && (
        <BarChartCard title={t('progress.recovery.metricName.steps')} data={stepSeries} xKey="date" xFormatter={(d) => formatDate(d, { month: 'short', day: 'numeric' })} series={[{ key: 'value', label: t('progress.recovery.metricName.steps') }]} valueFormatter={(v) => formatNumber(v)} height={240} />
      )}
    </Stack>
  )
}
