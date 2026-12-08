import { Box, Button, ButtonBase, Chip, LinearProgress, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import EventRoundedIcon from '@mui/icons-material/EventRounded'
import { api, unwrap } from '../../api/client'
import RingProgress from '../../components/display/RingProgress'
import SectionCard from '../../components/display/SectionCard'
import DeltaChip from '../../components/display/DeltaChip'
import ErrorState from '../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../components/feedback/LoadingState'
import { useFeature } from '../../app/AuthProvider'
import { useToast } from '../../app/ToastProvider'
import useFormat from '../../hooks/useFormat'
import TodayWorkoutCard from '../training/player/TodayWorkoutCard'
import { WelcomeHero, useDashboard, useDashboardTitle } from './DashboardShell'
import './dashboardI18n'

/** Player "Today": workout hero, readiness, streaks, habits, check-ins, body stats, appointments. */
export default function PlayerDashboard() {
  const { t } = useTranslation()
  useDashboardTitle()
  const query = useDashboard('player')
  const trainingEnabled = useFeature('training')
  const d = query.data || {}
  const readiness = d.readiness
  const aside = readiness?.logged ? (
    <Tooltip title={readiness.disclaimer || ''}>
      <Box>
        <RingProgress value={readiness.score} size={120} label={readiness.score} caption={t('pdash.readiness')} aria-label={t('pdash.readiness')} />
      </Box>
    </Tooltip>
  ) : null

  return (
    <Stack spacing={3}>
      <WelcomeHero eyebrow={t('nav.today')} subtitle={t('dashboard.playerSubtitle')} aside={aside} />
      {trainingEnabled && <TodayWorkoutCard />}
      {query.isLoading ? (
        <CardsSkeleton count={4} height={150} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : (
        <>
          {d.streaks && <StreakRow streaks={d.streaks} />}
          <Grid container spacing={2.5}>
            {d.habits_today?.length > 0 && (
              <Grid size={{ xs: 12, md: 7 }}>
                <HabitsCard habits={d.habits_today} />
              </Grid>
            )}
            <Grid size={{ xs: 12, md: d.habits_today?.length ? 5 : 12 }}>
              <Stack spacing={2.5}>
                {d.pending_check_ins?.length > 0 && <CheckInCard items={d.pending_check_ins} />}
                {d.latest_measurements?.length > 0 && <MeasurementsCard items={d.latest_measurements} />}
                {d.upcoming_appointments?.length > 0 && <AppointmentsCard items={d.upcoming_appointments} />}
              </Stack>
            </Grid>
          </Grid>
          {readiness?.logged && (
            <Typography variant="caption" color="text.secondary">{readiness.disclaimer}</Typography>
          )}
        </>
      )}
    </Stack>
  )
}

function StreakRow({ streaks }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const items = [
    ['workout', '#FF6B4A'],
    ['habit', theme.palette.primary.main],
    ['check_in', theme.palette.secondary.main],
    ['login', theme.palette.info.main],
  ].filter(([k]) => streaks[k]?.available !== false && streaks[k])
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: `repeat(${items.length}, 1fr)` }, gap: 1.5 }}>
      {items.map(([key, color]) => {
        const s = streaks[key]
        return (
          <Box key={key} sx={{ p: 2, borderRadius: 4, border: `1px solid ${alpha(color, 0.25)}`, background: `linear-gradient(135deg, ${alpha(color, 0.12)}, transparent 70%)` }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalFireDepartmentRoundedIcon sx={{ color, opacity: s.current ? 1 : 0.35 }} />
              <Typography variant="caption" color="text.secondary" fontWeight={700}>{t(`pdash.streak.${key}`)}</Typography>
            </Stack>
            <Typography variant="stat" sx={{ mt: 0.5, display: 'block' }}>
              {s.current}
              <Typography component="span" variant="body2" color="text.secondary" sx={{ marginInlineStart: 0.75, fontFamily: 'inherit' }}>{t(`pdash.unit.${s.unit}`, { defaultValue: s.unit })}</Typography>
            </Typography>
            <Typography variant="caption" color="text.secondary">{t('pdash.best', { value: s.best })}</Typography>
          </Box>
        )
      })}
    </Box>
  )
}

function HabitsCard({ habits }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const qc = useQueryClient()
  const toast = useToast()
  const { formatNumber } = useFormat()
  const mutation = useMutation({
    mutationFn: ({ id, value, completed }) => api.post(`/player/habits/${id}/log`, { value, completed }).then(unwrap),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dashboard', 'player'] }),
    onError: (e) => toast.error(e),
  })
  const done = habits.filter((h) => h.completed).length
  return (
    <SectionCard
      title={t('pdash.habitsToday')}
      subtitle={t('pdash.habitsDone', { done, total: habits.length })}
      action={<Button size="small" component={RouterLink} to="/player/habits">{t('pdash.viewAll')}</Button>}
    >
      <Stack spacing={1.25}>
        {habits.map((h) => {
          const color = h.habit?.color || theme.palette.primary.main
          const pct = Math.min(100, h.progress_percent || 0)
          return (
            <Stack key={h.assignment_id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.25, borderRadius: 3, border: `1px solid ${theme.palette.divider}`, bgcolor: h.completed ? alpha(color, 0.08) : 'transparent' }}>
              <ButtonBase
                onClick={() => mutation.mutate({ id: h.assignment_id, value: h.completed ? 0 : h.target, completed: !h.completed })}
                disabled={mutation.isPending}
                aria-pressed={h.completed}
                aria-label={h.habit?.name}
                sx={{ width: 44, height: 44, borderRadius: '50%', flexShrink: 0, border: `2px solid ${color}`, bgcolor: h.completed ? color : 'transparent', color: h.completed ? theme.palette.getContrastText(color) : color, transition: 'all .15s', '&:active': { transform: 'scale(0.92)' } }}
              >
                <CheckRoundedIcon />
              </ButtonBase>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" justifyContent="space-between" spacing={1}>
                  <Typography fontWeight={700} noWrap>{h.habit?.name}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                    {formatNumber(h.log?.value || 0)} / {formatNumber(h.target)} {h.unit}
                  </Typography>
                </Stack>
                <LinearProgress variant="determinate" value={pct} sx={{ mt: 0.75, height: 6, borderRadius: 3, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 3 } }} />
              </Box>
              {h.streak?.current > 0 && <Chip size="small" icon={<LocalFireDepartmentRoundedIcon />} label={h.streak.current} sx={{ fontWeight: 700 }} />}
            </Stack>
          )
        })}
      </Stack>
    </SectionCard>
  )
}

function CheckInCard({ items }) {
  const { t } = useTranslation()
  const { formatRelative } = useFormat()
  const first = items[0]
  return (
    <SectionCard variant="accent" icon={<FactCheckRoundedIcon />} title={first.form?.name} subtitle={t('pdash.checkInDue', { when: formatRelative(first.due_at) })}>
      <Button variant="contained" component={RouterLink} to={`/player/check-ins/${first.id}`} sx={{ borderRadius: 999 }}>
        {t('pdash.fillCheckIn')}
      </Button>
    </SectionCard>
  )
}

function MeasurementsCard({ items }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  return (
    <SectionCard title={t('pdash.bodyStats')} action={<Button size="small" component={RouterLink} to="/player/progress">{t('pdash.viewAll')}</Button>}>
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', rowGap: 2 }}>
        {items.map((m) => (
          <Box key={m.type.id} sx={{ minWidth: 120 }}>
            <Typography variant="caption" color="text.secondary">{m.type.name}</Typography>
            <Stack direction="row" spacing={1} alignItems="baseline">
              <Typography variant="stat" sx={{ fontSize: '1.6rem' }}>{formatNumber(m.latest?.display_value)}</Typography>
              <Typography variant="body2" color="text.secondary">{m.display_unit}</Typography>
            </Stack>
            {m.delta_first_percent != null && <DeltaChip value={m.delta_first_percent} />}
          </Box>
        ))}
      </Stack>
    </SectionCard>
  )
}

function AppointmentsCard({ items }) {
  const { t } = useTranslation()
  const { formatDateTime } = useFormat()
  return (
    <SectionCard title={t('pdash.upcoming')} icon={<EventRoundedIcon />}>
      <Stack spacing={1.25}>
        {items.slice(0, 3).map((a) => (
          <Stack key={a.id} direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ width: 4, alignSelf: 'stretch', borderRadius: 2, bgcolor: a.type?.color || 'primary.main' }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} noWrap>{a.type?.name} · {a.coach?.name}</Typography>
              <Typography variant="caption" color="text.secondary">{formatDateTime(a.starts_at)}{a.location ? ` · ${a.location}` : ''}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  )
}
