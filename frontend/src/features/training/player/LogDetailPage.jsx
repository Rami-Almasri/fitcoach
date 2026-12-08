import { Box, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatCard from '../../../components/display/StatCard'
import StatusChip from '../../../components/display/StatusChip'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi, TRACKING_FIELDS } from '../api'
import { SET_TYPE_COLORS, clock, useWeightUnit } from '../units'
import PrCelebration from './PrCelebration'
import { statusMap } from './WorkoutsPage'
import '../i18n'

/** Read-only summary of a logged workout: totals, PRs and every set. */
export default function LogDetailPage({ fetcher }) {
  const { logId } = useParams()
  const { t } = useTranslation()
  const w = useWeightUnit()
  const { formatDateTime } = useFormat()
  const q = useQuery({ queryKey: ['workout-log', logId], queryFn: () => (fetcher ? fetcher(logId) : playerTrainingApi.log(logId)) })

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />
  const log = q.data

  return (
    <Stack spacing={3}>
      <PageHeader title={log.workout?.name || '—'} subtitle={formatDateTime(log.completed_at || log.started_at)} actions={<StatusChip status={log.status} map={statusMap} size="medium" />} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.summary.duration')} value={clock(log.duration_seconds)} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.session.volume')} value={w.fmtVolume(log.total_volume_kg)} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.session.sets')} value={log.total_sets ?? 0} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('training.session.rpe')} value={log.rpe_session ?? '—'} /></Grid>
      </Grid>
      {log.personal_records?.length > 0 && <PrCelebration records={log.personal_records} />}
      {log.notes && (
        <SectionCard title={t('training.session.notes')}>
          <Typography sx={{ whiteSpace: 'pre-line' }}>{log.notes}</Typography>
        </SectionCard>
      )}
      {(log.exercises || []).map((ex) => {
        const fields = TRACKING_FIELDS[ex.exercise?.tracking_type] || TRACKING_FIELDS.weight_reps
        return (
          <SectionCard
            key={ex.id}
            flush
            title={
              <Box component={RouterLink} to={`/player/exercises/${ex.exercise_id}/history`} sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: 'primary.main' } }}>
                {ex.exercise?.name}
              </Box>
            }
            subtitle={ex.substituted_from ? `↔ ${ex.substituted_from.name}` : undefined}
            action={ex.skipped ? <Chip size="small" label={t('training.session.skipped')} /> : null}
          >
            {!ex.skipped && (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('training.session.set')}</TableCell>
                      {fields.includes('weight_kg') && <TableCell align="right">{t('training.session.weight')}</TableCell>}
                      {fields.includes('reps') && <TableCell align="right">{t('training.session.reps')}</TableCell>}
                      {fields.includes('duration_seconds') && <TableCell align="right">{t('training.session.duration')}</TableCell>}
                      {fields.includes('distance_m') && <TableCell align="right">{t('training.session.distance')}</TableCell>}
                      {fields.includes('rpe') && <TableCell align="right">{t('training.session.rpe')}</TableCell>}
                      <TableCell align="right" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(ex.sets || []).map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <Typography component="span" fontWeight={800} sx={{ color: SET_TYPE_COLORS[s.set_type] || 'text.primary' }}>{s.set_number}</Typography>
                          {s.set_type !== 'working' && <Typography component="span" variant="caption" color="text.secondary" sx={{ marginInlineStart: 1 }}>{t(`training.setType.${s.set_type}`, { defaultValue: s.set_type })}</Typography>}
                        </TableCell>
                        {fields.includes('weight_kg') && <TableCell align="right" dir="ltr">{w.fmt(s.weight_kg)}</TableCell>}
                        {fields.includes('reps') && <TableCell align="right">{s.reps ?? '—'}</TableCell>}
                        {fields.includes('duration_seconds') && <TableCell align="right" dir="ltr">{s.duration_seconds ? clock(s.duration_seconds) : '—'}</TableCell>}
                        {fields.includes('distance_m') && <TableCell align="right" dir="ltr">{w.fmtDistance(s.distance_m)}</TableCell>}
                        {fields.includes('rpe') && <TableCell align="right">{s.rpe ?? '—'}</TableCell>}
                        <TableCell align="right">{s.is_pr && <EmojiEventsRoundedIcon fontSize="small" sx={{ color: '#FFC93C' }} titleAccess={t('training.pr.newPr')} />}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </SectionCard>
        )
      })}
    </Stack>
  )
}
