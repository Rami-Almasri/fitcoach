import { Box, Button, Chip, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import ErrorState from '../../../components/feedback/ErrorState'
import { flipInRtl } from '../../../components/rtl'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi } from '../api'
import '../i18n'

export const todayQueryKey = ['player', 'training', 'today']

/** Hero card for the player's workout today (or the next upcoming one). */
export default function TodayWorkoutCard({ compact = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate } = useFormat()
  const query = useQuery({ queryKey: todayQueryKey, queryFn: playerTrainingApi.today })

  if (query.isLoading) return <Skeleton variant="rounded" height={compact ? 180 : 260} sx={{ borderRadius: 4 }} />
  if (query.isError) return <ErrorState compact error={query.error} onRetry={query.refetch} />

  const data = query.data || {}
  const today = (data.workouts || []).find((w) => w.status !== 'completed') || (data.workouts || [])[0]
  const upcoming = data.next_upcoming
  const card = today || upcoming
  const isToday = Boolean(today)
  const primary = theme.palette.primary.main

  if (!card) {
    return (
      <HeroShell primary={primary}>
        <Stack direction="row" spacing={2} alignItems="center">
          <IconTile primary={primary}><SelfImprovementRoundedIcon /></IconTile>
          <Box>
            <Typography variant="eyebrow" color="text.secondary">{t('training.todaysWorkout')}</Typography>
            <Typography variant="h5" fontWeight={700}>{t('training.nothingScheduled')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 520 }}>{t('training.nothingScheduledText')}</Typography>
          </Box>
        </Stack>
      </HeroShell>
    )
  }

  const w = card.workout || {}
  const done = isToday && (card.status === 'completed' || card.status === 'partial')
  const active = isToday && card.active_log_id
  const to = done && card.completed_workout_log_id ? `/player/workouts/logs/${card.completed_workout_log_id}` : `/player/workout/${card.id}`

  return (
    <HeroShell primary={primary} done={done}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }} justifyContent="space-between">
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
            <Typography variant="eyebrow" sx={{ color: primary }}>
              {isToday ? t('training.todaysWorkout') : `${t('training.restDay')} · ${t('training.upNext')}`}
            </Typography>
            {!isToday && <Chip size="small" label={formatDate(card.scheduled_date, { weekday: 'long', month: 'short', day: 'numeric' })} />}
            {card.program?.name && (
              <Chip size="small" variant="outlined" label={[card.program.name, card.week_number && t('training.week', { n: card.week_number })].filter(Boolean).join(' · ')} />
            )}
          </Stack>
          <Typography variant="display2" component="h2" sx={{ wordBreak: 'break-word' }}>{w.name}</Typography>
          <Stack direction="row" spacing={2.5} sx={{ mt: 1.5, color: 'text.secondary', flexWrap: 'wrap', rowGap: 1 }}>
            {w.estimated_duration_minutes ? (
              <Meta icon={<TimerOutlinedIcon fontSize="small" />} text={t('training.minutes', { count: w.estimated_duration_minutes })} />
            ) : null}
            <Meta icon={<FitnessCenterRoundedIcon fontSize="small" />} text={t('training.exercises', { count: w.exercise_count || 0 })} />
          </Stack>
          {!compact && card.target_muscles?.length > 0 && (
            <Stack direction="row" spacing={0.75} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 0.75 }} aria-label={t('training.targetMuscles')}>
              {card.target_muscles.slice(0, 8).map((m) => (
                <Chip key={m.id} size="small" label={m.name} sx={{ bgcolor: alpha(primary, 0.12), color: 'text.primary', fontWeight: 600 }} />
              ))}
            </Stack>
          )}
          {!compact && (card.notes || w.notes) && (
            <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.text.primary, 0.04), borderInlineStart: `3px solid ${primary}`, maxWidth: 640 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>{t('training.coachNotes')}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{card.notes || w.notes}</Typography>
            </Box>
          )}
        </Box>
        <Box sx={{ flexShrink: 0 }}>
          {done ? (
            <Button component={RouterLink} to={to} size="large" variant="outlined" color="success" startIcon={<CheckCircleRoundedIcon />} sx={{ borderRadius: 999, px: 3 }}>
              {t('training.viewSummary')}
            </Button>
          ) : isToday ? (
            <Button
              component={RouterLink}
              to={to}
              size="large"
              variant="contained"
              startIcon={<PlayArrowRoundedIcon />}
              sx={{ borderRadius: 999, px: 4, py: 1.5, fontSize: '1.05rem', fontWeight: 800, boxShadow: `0 10px 30px ${alpha(primary, 0.35)}`, width: { xs: '100%', md: 'auto' } }}
            >
              {active ? t('training.continue') : t('training.start')}
            </Button>
          ) : (
            <Button component={RouterLink} to="/player/workouts" endIcon={<ChevronRightRoundedIcon sx={flipInRtl} />}>
              {t('training.schedule')}
            </Button>
          )}
        </Box>
      </Stack>
    </HeroShell>
  )
}

function HeroShell({ children, primary, done }) {
  const theme = useTheme()
  const accent = done ? theme.palette.success.main : primary
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 4,
        p: { xs: 2.5, md: 3.5 },
        border: `1px solid ${alpha(accent, 0.25)}`,
        background: `radial-gradient(120% 140% at 100% 0%, ${alpha(accent, 0.18)} 0%, transparent 55%), linear-gradient(160deg, ${alpha(theme.palette.background.paper, 0.9)}, ${theme.palette.background.paper})`,
        '&::after': {
          content: '""',
          position: 'absolute',
          insetInlineEnd: -60,
          bottom: -80,
          width: 240,
          height: 240,
          borderRadius: '50%',
          border: `28px solid ${alpha(accent, 0.07)}`,
          pointerEvents: 'none',
        },
      }}
    >
      {children}
    </Box>
  )
}

function IconTile({ children, primary }) {
  return (
    <Box sx={{ width: 56, height: 56, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: alpha(primary, 0.14), color: primary, flexShrink: 0 }}>
      {children}
    </Box>
  )
}

function Meta({ icon, text }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      {icon}
      <Typography variant="body2" fontWeight={600}>{text}</Typography>
    </Stack>
  )
}
