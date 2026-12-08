import { Box, Button, Stack, Typography } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatCard from '../../../components/display/StatCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { AreaChartCard, LineChartCard } from '../../../components/charts'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi } from '../api'
import { clock, useWeightUnit } from '../units'
import { usePrValue } from './PrCelebration'
import '../i18n'

/** Strength history for one exercise: bests, e1RM/volume trends, PRs and sessions. */
export default function ExerciseHistoryPage({ fetcher }) {
  const { exerciseId } = useParams()
  const { t } = useTranslation()
  const w = useWeightUnit()
  const fmtPr = usePrValue()
  const { formatDate } = useFormat()
  const q = useQuery({ queryKey: ['exercise-history', exerciseId], queryFn: () => (fetcher ? fetcher(exerciseId) : playerTrainingApi.exerciseHistory(exerciseId)) })

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />
  const d = q.data || {}
  const ex = d.exercise || {}
  const s = d.summary || {}
  const weighted = ex.tracks_weight
  const trend = (d.trend || []).map((p) => ({
    date: formatDate(p.date, { month: 'short', day: 'numeric' }),
    e1rm: p.estimated_1rm != null ? w.toDisplay(p.estimated_1rm) : null,
    max: p.max_weight_kg != null ? w.toDisplay(p.max_weight_kg) : null,
    volume: p.volume_kg != null ? Math.round(w.unit === 'lb' ? p.volume_kg / 0.45359237 : p.volume_kg) : null,
    reps: p.max_reps,
  }))

  return (
    <Stack spacing={3}>
      <PageHeader
        title={ex.name || t('training.exerciseHistory')}
        eyebrow={t('training.exerciseHistory')}
        actions={ex.slug ? <Button component={RouterLink} to={`/player/exercises/${ex.slug}`} variant="outlined">{t('training.session.instructions')}</Button> : null}
      />
      {!s.total_sessions ? (
        <EmptyState title={t('training.noHistory')} description={t('training.noHistoryText')} />
      ) : (
        <>
          <Grid container spacing={2}>
            {weighted && <Grid size={{ xs: 6, md: 3 }}><StatCard variant="hero" label={t('training.bestE1rm')} value={s.best_e1rm ? w.fmt(s.best_e1rm.value) : '—'} /></Grid>}
            {weighted && <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.bestWeight')} value={s.best_weight ? `${w.fmt(s.best_weight.value)} × ${s.best_weight.reps}` : '—'} /></Grid>}
            <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.totalSessions')} value={s.total_sessions} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.pr.personalRecords')} value={(d.personal_records || []).length} /></Grid>
          </Grid>
          {weighted ? (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 7 }}>
                <LineChartCard title={t('training.e1rmTrend')} data={trend} xKey="date" dots series={[{ key: 'e1rm', label: t('training.bestE1rm') }, { key: 'max', label: t('training.bestWeight') }]} valueFormatter={(v) => `${v} ${w.unit}`} legend />
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <AreaChartCard title={t('training.volumeTrend')} data={trend} xKey="date" series={[{ key: 'volume', label: t('training.session.volume') }]} valueFormatter={(v) => `${v} ${w.unit}`} />
              </Grid>
            </Grid>
          ) : (
            <LineChartCard title={t('training.progressCharts')} data={trend} xKey="date" dots series={[{ key: 'reps', label: t('training.session.reps') }]} />
          )}
          {(d.personal_records || []).length > 0 && (
            <SectionCard title={t('training.pr.personalRecords')} flush>
              <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {d.personal_records.slice(0, 10).map((pr) => (
                  <Stack key={pr.id} direction="row" justifyContent="space-between" sx={{ px: 2.5, py: 1.5 }}>
                    <Box>
                      <Typography fontWeight={700}>{t(`training.pr.${pr.type}`)}</Typography>
                      <Typography variant="caption" color="text.secondary">{formatDate(pr.achieved_at)}</Typography>
                    </Box>
                    <Typography variant="stat" dir="ltr" sx={{ fontSize: '1.25rem', color: '#FFC93C' }}>{fmtPr(pr)}</Typography>
                  </Stack>
                ))}
              </Stack>
            </SectionCard>
          )}
          <SectionCard title={t('training.recentSessions')} flush>
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
              {(d.sessions || []).map((sess) => (
                <Box key={sess.workout_log_id} component={RouterLink} to={`/player/workouts/logs/${sess.workout_log_id}`} sx={{ px: 2.5, py: 1.5, display: 'block', color: 'inherit', textDecoration: 'none', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Stack direction="row" justifyContent="space-between" spacing={2}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>{formatDate(sess.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {sess.workout_name}</Typography>
                      <Typography variant="caption" color="text.secondary" dir="ltr" sx={{ display: 'block' }}>
                        {(sess.sets || []).filter((x) => x.set_type !== 'warmup').map((x) => (weighted ? `${w.toDisplay(x.weight_kg)}×${x.reps}` : x.reps ?? clock(x.duration_seconds))).join('  ·  ')}
                      </Typography>
                    </Box>
                    {weighted && <Typography fontWeight={700} dir="ltr" sx={{ flexShrink: 0 }}>{w.fmtVolume(sess.volume_kg)}</Typography>}
                  </Stack>
                </Box>
              ))}
            </Stack>
          </SectionCard>
        </>
      )}
    </Stack>
  )
}
