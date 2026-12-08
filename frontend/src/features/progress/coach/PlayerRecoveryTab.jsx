import { useMemo } from 'react'
import { Stack } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import SectionCard from '../../../components/display/SectionCard'
import ErrorState from '../../../components/feedback/ErrorState'
import LoadingState from '../../../components/feedback/LoadingState'
import { recoveryApi } from '../api'
import ReadinessRing from '../recovery/ReadinessRing'
import RecoveryTrend from '../recovery/RecoveryTrend'
import '../i18n'

/** Coach player-profile tab: readiness estimate + recovery trend. */
export default function PlayerRecoveryTab({ player }) {
  const api = useMemo(() => recoveryApi(`/coach/players/${player.id}`), [player.id])
  const q = useQuery({ queryKey: ['progress', 'player-recovery', player.id, 'trend', 30], queryFn: () => api.trend({ days: 30 }) })
  if (q.isLoading) return <LoadingState />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  return (
    <Stack spacing={3}>
      <SectionCard variant="hero"><ReadinessRing today={q.data?.today} /></SectionCard>
      <RecoveryTrend api={api} queryKey={['progress', 'player-recovery', player.id]} />
    </Stack>
  )
}
