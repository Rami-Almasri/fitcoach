import { useMemo, useState } from 'react'
import { Box, Button, ButtonBase, Grid2 as Grid, IconButton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import { RingProgressCard } from '../../../components/display/RingProgress'
import StatCard from '../../../components/display/StatCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { flipInRtl } from '../../../components/rtl'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi } from '../api'
import { STATUS_COLORS, clock, useWeightUnit } from '../units'
import TodayWorkoutCard from './TodayWorkoutCard'
import '../i18n'

export const statusMap = Object.fromEntries(Object.entries(STATUS_COLORS).map(([k, color]) => [k, { color, labelKey: `training.status.${k}` }]))

/** Player training hub: today, this week's schedule, stats and recent sessions. */
export default function WorkoutsPage() {
  const { t } = useTranslation()
  const [weekOffset, setWeekOffset] = useState(0)
  const start = dayjs().startOf('week').add(1, 'day').add(weekOffset, 'week')
  const from = start.format('YYYY-MM-DD')
  const to = start.add(6, 'day').format('YYYY-MM-DD')
  const scheduleQ = useQuery({ queryKey: ['player', 'schedule', from, to], queryFn: () => playerTrainingApi.schedule({ from, to }) })
  const summaryQ = useQuery({ queryKey: ['player', 'training-summary'], queryFn: playerTrainingApi.summary })

  return (
    <Stack spacing={3}>
      <PageHeader title={t('training.workouts')} eyebrow={t('training.thisWeek')} />
      <TodayWorkoutCard />
      <SummaryRow query={summaryQ} />
      <SectionCard
        title={t('training.schedule')}
        action={
          <Stack direction="row" spacing={0.5} alignItems="center">
            <IconButton size="small" onClick={() => setWeekOffset((o) => o - 1)} aria-label="previous week"><ChevronLeftRoundedIcon sx={flipInRtl} /></IconButton>
            <Button size="small" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0}>{t('training.thisWeek')}</Button>
            <IconButton size="small" onClick={() => setWeekOffset((o) => o + 1)} aria-label="next week"><ChevronRightRoundedIcon sx={flipInRtl} /></IconButton>
          </Stack>
        }
      >
        <WeekStrip start={start} query={scheduleQ} />
      </SectionCard>
      <RecentSessions />
    </Stack>
  )
}

function SummaryRow({ query }) {
  const { t } = useTranslation()
  const s = query.data || {}
  if (query.isLoading) return <CardsSkeleton count={3} height={110} />
  if (query.isError) return null
  const compliance = s.compliance?.week?.compliance_percent ?? null
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 6, md: 4 }}>
        <StatCard label={t('training.stats.workoutsWeek')} value={s.workouts_this_week ?? s.week?.workouts ?? 0} icon={<EmojiEventsRoundedIcon />} />
      </Grid>
      <Grid size={{ xs: 6, md: 4 }}>
        <StatCard label={t('training.stats.streak')} value={t('training.stats.days', { count: s.streak_days ?? s.streak?.current ?? 0 })} icon={<LocalFireDepartmentRoundedIcon />} />
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        {typeof compliance === 'number' ? (
          <RingProgressCard title={t('training.stats.compliance')} value={Math.round(compliance)} size={84} thickness={8} />
        ) : (
          <StatCard label={t('training.stats.workoutsMonth')} value={s.workouts_this_month ?? s.month?.workouts ?? 0} />
        )}
      </Grid>
    </Grid>
  )
}

function WeekStrip({ start, query }) {
  const theme = useTheme()
  const navigate = useNavigate()
  const { formatDate } = useFormat()
  const items = useMemo(() => {
    const list = Array.isArray(query.data) ? query.data : query.data?.workouts || query.data?.items || []
    const byDate = {}
    list.forEach((w) => {
      ;(byDate[w.scheduled_date] = byDate[w.scheduled_date] || []).push(w)
    })
    return byDate
  }, [query.data])

  if (query.isError) return <ErrorState compact error={query.error} onRetry={query.refetch} />

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(7, minmax(44px, 1fr))' }, gap: 1, overflowX: 'auto' }}>
      {Array.from({ length: 7 }, (_, i) => {
        const day = start.add(i, 'day')
        const key = day.format('YYYY-MM-DD')
        const list = items[key] || []
        const isToday = day.isSame(dayjs(), 'day')
        const first = list[0]
        const color = first ? theme.palette[STATUS_COLORS[first.status]]?.main || theme.palette.primary.main : null
        return (
          <ButtonBase
            key={key}
            disabled={!first}
            onClick={() => first && navigate(first.completed_workout_log_id ? `/player/workouts/logs/${first.completed_workout_log_id}` : `/player/workout/${first.id}`)}
            sx={{
              flexDirection: 'column',
              alignItems: 'stretch',
              p: 1,
              minHeight: 96,
              borderRadius: 3,
              textAlign: 'start',
              border: `1px solid ${isToday ? theme.palette.primary.main : theme.palette.divider}`,
              bgcolor: isToday ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
              opacity: query.isLoading ? 0.5 : 1,
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>{formatDate(day, { weekday: 'short' })}</Typography>
            <Typography variant="stat" sx={{ fontSize: '1.35rem' }}>{day.date()}</Typography>
            {first ? (
              <Box sx={{ mt: 'auto' }}>
                <Box sx={{ height: 4, borderRadius: 2, bgcolor: color, mb: 0.5 }} />
                <Typography variant="caption" fontWeight={700} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.2 }}>
                  {first.workout?.name}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ mt: 'auto', height: 4, borderRadius: 2, bgcolor: 'action.hover' }} />
            )}
          </ButtonBase>
        )
      })}
    </Box>
  )
}

function RecentSessions() {
  const { t } = useTranslation()
  const w = useWeightUnit()
  const { formatDate } = useFormat()
  const q = useQuery({ queryKey: ['player', 'workout-logs', 'recent'], queryFn: () => playerTrainingApi.logs({ per_page: 5 }) })
  const logs = q.data?.data || []
  return (
    <SectionCard title={t('training.recentSessions')} action={<Button component={RouterLink} to="/player/history" size="small">{t('training.history')}</Button>} flush>
      {q.isLoading ? (
        <Box sx={{ p: 2 }}><CardsSkeleton count={2} height={64} /></Box>
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={q.refetch} />
      ) : logs.length === 0 ? (
        <EmptyState compact title={t('training.noHistory')} description={t('training.noHistoryText')} />
      ) : (
        <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
          {logs.map((log) => <LogRow key={log.id} log={log} w={w} formatDate={formatDate} />)}
        </Stack>
      )}
    </SectionCard>
  )
}

export function LogRow({ log, w, formatDate }) {
  const { t } = useTranslation()
  const prCount = log.personal_records_count ?? log.personal_records?.length ?? 0
  return (
    <ButtonBase component={RouterLink} to={`/player/workouts/logs/${log.id}`} sx={{ display: 'flex', justifyContent: 'flex-start', px: 2.5, py: 1.75, textAlign: 'start', '&:hover': { bgcolor: 'action.hover' } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={700} noWrap>{log.workout?.name || '—'}</Typography>
        <Typography variant="caption" color="text.secondary">
          {formatDate(log.completed_at || log.started_at, { weekday: 'short', month: 'short', day: 'numeric' })}
          {log.duration_seconds ? ` · ${clock(log.duration_seconds)}` : ''}
          {log.total_volume_kg ? ` · ${w.fmtVolume(log.total_volume_kg)}` : ''}
        </Typography>
      </Box>
      <Stack direction="row" spacing={1} alignItems="center">
        {prCount > 0 && <StatusChip status="pr" map={{ pr: { color: 'warning', label: `${prCount} PR` } }} dot={false} />}
        <StatusChip status={log.status} map={statusMap} />
      </Stack>
    </ButtonBase>
  )
}
