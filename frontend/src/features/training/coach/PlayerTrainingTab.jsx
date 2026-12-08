import { Box, Button, Chip, LinearProgress, Stack, TextField, Typography } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import StopRoundedIcon from '@mui/icons-material/StopRounded'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import { RingProgressCard } from '../../../components/display/RingProgress'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { coachTrainingApi } from '../api'
import { clock, useWeightUnit } from '../units'
import { usePrValue } from '../player/PrCelebration'
import { statusMap } from '../player/WorkoutsPage'
import '../i18n'

const ASSIGNMENT_STATUS = { active: { color: 'success' }, paused: { color: 'warning' }, completed: { color: 'info' }, cancelled: { color: 'default' }, replaced: { color: 'default' } }

/** Coach view of a player's training: assignments, schedule, compliance, logs and PRs. */
export default function PlayerTrainingTab({ player }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const w = useWeightUnit()
  const fmtPr = usePrValue()
  const { formatDate } = useFormat()
  const canAssign = useCan('programs.assign')
  const q = useQuery({ queryKey: ['coach', 'player-training', player.id], queryFn: () => coachTrainingApi.playerTraining(player.id) })

  const act = async (id, action, msgKey, needsConfirm) => {
    if (needsConfirm && !(await confirm({ title: t(`training.coachTab.${action}`), destructive: action === 'cancel' }))) return
    try {
      await coachTrainingApi.assignmentAction(id, action)
      toast.success(t(msgKey))
      qc.invalidateQueries({ queryKey: ['coach', 'player-training', player.id] })
    } catch (e) {
      toast.error(e)
    }
  }
  const reschedule = async (sw, date) => {
    try {
      await coachTrainingApi.reschedule(sw.id, date)
      toast.success(t('training.coachTab.rescheduled'))
      qc.invalidateQueries({ queryKey: ['coach', 'player-training', player.id] })
    } catch (e) {
      toast.error(e)
    }
  }

  if (q.isLoading) return <CardsSkeleton count={3} height={140} />
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />
  const d = q.data || {}
  const c7 = d.compliance?.last_7_days
  const c30 = d.compliance?.last_30_days

  return (
    <Stack spacing={2.5}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <RingProgressCard title={t('training.coachTab.compliance7')} value={Math.round(c7?.compliance_percent ?? 0)} description={c7 ? t('training.coachTab.complianceText', c7) : ''} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <RingProgressCard title={t('training.coachTab.compliance30')} value={Math.round(c30?.compliance_percent ?? 0)} description={c30 ? t('training.coachTab.complianceText', c30) : ''} />
        </Grid>
      </Grid>

      <SectionCard title={t('training.coachTab.assignments')} action={canAssign && <Button size="small" component={RouterLink} to="/coach/programs">{t('training.program.assign')}</Button>}>
        {(d.current_assignments || []).length === 0 ? (
          <EmptyState compact title={t('training.coachTab.noAssignment')} description={t('training.coachTab.noAssignmentText')} />
        ) : (
          <Stack spacing={2}>
            {d.current_assignments.map((a) => (
              <Box key={a.id}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                  <Typography fontWeight={800} component={RouterLink} to={`/coach/programs/${a.program_id}`} sx={{ color: 'inherit', textDecoration: 'none' }}>{a.program?.name}</Typography>
                  <StatusChip status={a.status} map={ASSIGNMENT_STATUS} />
                  <Box sx={{ flex: 1 }} />
                  {canAssign && a.status === 'active' && <Button size="small" startIcon={<PauseRoundedIcon />} onClick={() => act(a.id, 'pause', 'training.coachTab.paused')}>{t('training.coachTab.pause')}</Button>}
                  {canAssign && a.status === 'paused' && <Button size="small" startIcon={<PlayArrowRoundedIcon />} onClick={() => act(a.id, 'resume', 'training.coachTab.resumed')}>{t('training.coachTab.resume')}</Button>}
                  {canAssign && ['active', 'paused'].includes(a.status) && <Button size="small" color="error" startIcon={<StopRoundedIcon />} onClick={() => act(a.id, 'cancel', 'training.coachTab.cancelled', true)}>{t('training.coachTab.cancel')}</Button>}
                </Stack>
                <Typography variant="caption" color="text.secondary">{formatDate(a.start_date)} → {formatDate(a.end_date)}{a.notes ? ` · ${a.notes}` : ''}</Typography>
                <LinearProgress variant="determinate" value={a.progress?.percent_complete || 0} sx={{ mt: 1, height: 8, borderRadius: 4 }} />
                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
                  {['completed', 'partial', 'missed', 'remaining'].map((k) => (
                    <Chip key={k} size="small" variant="outlined" label={`${t(`training.status.${k}`, { defaultValue: t('training.coachTab.remaining') })}: ${a.progress?.[k] ?? 0}`} />
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </SectionCard>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <SectionCard title={t('training.upNext')} flush>
            {(d.upcoming || []).length === 0 ? <EmptyState compact title={t('training.nothingScheduled')} /> : (
              <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {d.upcoming.map((sw) => (
                  <Stack key={sw.id} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.25 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>{sw.workout?.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{sw.program?.name}</Typography>
                    </Box>
                    <TextField type="date" size="small" defaultValue={sw.scheduled_date} onBlur={(e) => e.target.value !== sw.scheduled_date && reschedule(sw, e.target.value)} disabled={!canAssign} sx={{ width: 160 }} inputProps={{ 'aria-label': t('training.coachTab.reschedule') }} />
                  </Stack>
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <SectionCard title={t('training.recentSessions')} flush>
            {(d.recent_logs || []).length === 0 ? <EmptyState compact title={t('training.noHistory')} /> : (
              <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {d.recent_logs.map((log) => (
                  <Stack key={log.id} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.25 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>{log.workout?.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(log.completed_at || log.started_at, { month: 'short', day: 'numeric' })} · {clock(log.duration_seconds)} · {w.fmtVolume(log.total_volume_kg)}{log.rpe_session ? ` · RPE ${log.rpe_session}` : ''}
                      </Typography>
                    </Box>
                    <StatusChip status={log.status} map={statusMap} />
                  </Stack>
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>
      </Grid>

      {(d.personal_records || []).length > 0 && (
        <SectionCard title={t('training.pr.personalRecords')}>
          <Grid container spacing={1.5}>
            {d.personal_records.slice(0, 9).map((pr) => (
              <Grid key={pr.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Box sx={{ p: 1.5, borderRadius: 3, border: 1, borderColor: 'divider' }}>
                  <Typography fontWeight={700} noWrap>{pr.exercise?.name}</Typography>
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                    <Typography variant="caption" color="text.secondary">{t(`training.pr.${pr.type}`)}</Typography>
                    <Typography variant="stat" dir="ltr" sx={{ fontSize: '1.2rem', color: '#FFC93C' }}>{fmtPr(pr)}</Typography>
                  </Stack>
                </Box>
              </Grid>
            ))}
          </Grid>
        </SectionCard>
      )}
    </Stack>
  )
}
