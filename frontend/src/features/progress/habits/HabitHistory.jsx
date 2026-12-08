import { useMemo } from 'react'
import { Box, Chip, Stack, Typography, alpha } from '@mui/material'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import HabitHeatmap from './HabitHeatmap'
import { HabitIcon } from './habitIcons'
import '../i18n'

const WEEKS = 16
const isoDaysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)

/** Per-habit heatmap + completion rate + streak. `fetchHistory({from,to})` returns `{habits:[...]}`. */
export default function HabitHistory({ queryKey, fetchHistory }) {
  const { t } = useTranslation()
  const range = useMemo(() => ({ from: isoDaysAgo(WEEKS * 7 - 1), to: isoDaysAgo(0) }), [])
  const q = useQuery({ queryKey: [...queryKey, range.from], queryFn: () => fetchHistory(range) })
  if (q.isLoading) return <CardsSkeleton count={2} />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const habits = q.data?.habits || []
  if (!habits.length) return <SectionCard variant="sunken"><EmptyState compact icon={<TaskAltRoundedIcon />} title={t('progress.habits.noHistory')} /></SectionCard>
  return (
    <Stack spacing={2}>
      {habits.map((h) => (
        <SectionCard key={h.assignment_id}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: h.habit.color, bgcolor: alpha(h.habit.color || '#888', 0.15) }}><HabitIcon name={h.habit.icon} fontSize="small" /></Box>
            <Typography variant="h5" sx={{ flex: 1, minWidth: 120 }}>{h.habit.name}</Typography>
            <Chip size="small" label={t('progress.habits.completionRate', { n: h.completion_rate })} />
            {h.streak && <Chip size="small" color="warning" variant="outlined" icon={<LocalFireDepartmentRoundedIcon />} label={t('progress.habits.streakBest', { current: h.streak.current, best: h.streak.best })} />}
          </Stack>
          <Box sx={{ mt: 1.5 }}><HabitHeatmap logs={h.logs} from={range.from} to={range.to} color={h.habit.color} /></Box>
        </SectionCard>
      ))}
    </Stack>
  )
}
