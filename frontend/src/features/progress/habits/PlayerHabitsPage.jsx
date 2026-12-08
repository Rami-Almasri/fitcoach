import { useState } from 'react'
import { Box, ButtonBase, IconButton, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import RingProgress from '../../../components/display/RingProgress'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useToast } from '../../../app/ToastProvider'
import { playerHabitsApi } from '../api'
import HabitHistory from './HabitHistory'
import { HabitIcon } from './habitIcons'
import '../i18n'

function stepFor(target) {
  if (!target) return 1
  if (target >= 5000) return 500
  if (target >= 1000) return 250
  if (target >= 100) return 50
  if (target >= 20) return 5
  return target >= 5 ? 1 : 0.5
}

function HabitRow({ h, onLog, busy }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const color = h.habit.color || theme.fc.brand.primary
  const value = Number(h.log?.value ?? 0)
  const step = stepFor(h.target)
  const hasTarget = h.target > 0 && h.unit
  const done = h.completed
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 4, border: `1px solid ${done ? alpha(color, 0.5) : theme.fc.border}`, bgcolor: done ? alpha(color, 0.08) : 'background.paper', opacity: h.scheduled_today ? 1 : 0.6, transition: 'all .2s' }}>
      <ButtonBase
        disabled={busy || !h.scheduled_today} aria-pressed={done} aria-label={`${h.habit.name}: ${t(done ? 'progress.habits.markUndone' : 'progress.habits.markDone')}`}
        onClick={() => onLog(h, hasTarget ? { value: done ? 0 : h.target, completed: !done } : { completed: !done, value: done ? 0 : 1 })}
        sx={{ width: 64, height: 64, borderRadius: '50%', flexShrink: 0, color: done ? '#fff' : color, bgcolor: done ? color : alpha(color, 0.14), border: `2px solid ${color}`, '&:focus-visible': { boxShadow: theme.fc.focusRing } }}
      >
        {done ? <CheckRoundedIcon sx={{ fontSize: 34 }} /> : <HabitIcon name={h.habit.icon} sx={{ fontSize: 30 }} />}
      </ButtonBase>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>{h.habit.name}</Typography>
        {hasTarget ? (
          <>
            <Typography variant="body2" color="text.secondary" className="fc-num">{value} / {h.target} {h.unit}</Typography>
            <LinearProgress variant="determinate" value={Math.min(100, h.progress_percent || 0)} aria-label={h.habit.name} sx={{ mt: 0.75, height: 6, borderRadius: 3, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: color } }} />
          </>
        ) : !h.scheduled_today ? <Typography variant="caption" color="text.secondary">{t('progress.habits.notToday')}</Typography> : null}
        {h.streak?.current > 0 && <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}><LocalFireDepartmentRoundedIcon sx={{ fontSize: 16, color: 'warning.main' }} /><Typography variant="caption" sx={{ fontWeight: 700 }}>{t('progress.habits.streakDays', { count: h.streak.current })}</Typography></Stack>}
      </Box>
      {hasTarget && h.scheduled_today && (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <IconButton aria-label={t('progress.habits.decrease')} disabled={busy || value <= 0} onClick={() => onLog(h, { value: Math.max(0, value - step) })}><RemoveRoundedIcon /></IconButton>
          <IconButton aria-label={t('progress.habits.increase')} disabled={busy} onClick={() => onLog(h, { value: value + step })} sx={{ bgcolor: alpha(color, 0.14), color }}><AddRoundedIcon /></IconButton>
        </Stack>
      )}
    </Box>
  )
}

/** Player habits: big tap targets, steppers, streaks, heatmap history. */
export default function PlayerHabitsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [busyId, setBusyId] = useState(null)
  const q = useQuery({ queryKey: ['progress', 'my-habits', 'today'], queryFn: playerHabitsApi.today })
  const log = useMutation({
    mutationFn: ({ h, body }) => playerHabitsApi.log(h.assignment_id, body),
    onMutate: ({ h }) => setBusyId(h.assignment_id),
    onSettled: () => setBusyId(null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['progress', 'my-habits'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) },
    onError: (e) => toast.error(e),
  })
  const habits = q.data || []
  const scheduled = habits.filter((h) => h.scheduled_today)
  const done = scheduled.filter((h) => h.completed).length
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.habits.myTitle')} subtitle={t('progress.habits.mySubtitle')} />
      {q.isLoading ? <CardsSkeleton count={3} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : habits.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<TaskAltRoundedIcon />} title={t('progress.habits.noneTitle')} description={t('progress.habits.noneText')} /></SectionCard>
      ) : (
        <>
          <SectionCard variant="hero">
            <Stack direction="row" spacing={2.5} alignItems="center">
              <RingProgress value={done} max={Math.max(1, scheduled.length)} size={96} thickness={9} label={`${done}/${scheduled.length}`} aria-label={t('progress.habits.today')} />
              <Box><Typography variant="h4">{t('progress.habits.today')}</Typography><Typography color="text.secondary">{t('progress.habits.doneOf', { done, total: scheduled.length })}</Typography></Box>
            </Stack>
          </SectionCard>
          <Stack spacing={1.5}>{habits.map((h) => <HabitRow key={h.assignment_id} h={h} busy={busyId === h.assignment_id} onLog={(hh, body) => log.mutate({ h: hh, body })} />)}</Stack>
          <Typography variant="h4" sx={{ pt: 1 }}>{t('progress.habits.history')}</Typography>
          <HabitHistory queryKey={['progress', 'my-habits', 'history']} fetchHistory={playerHabitsApi.history} />
        </>
      )}
    </Stack>
  )
}
