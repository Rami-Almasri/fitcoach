import { useMemo } from 'react'
import HabitHistory from '../habits/HabitHistory'
import { coachPlayerHabitsApi } from '../api'
import '../i18n'

/** Coach player-profile tab: habit heatmaps, completion rate and streaks. */
export default function PlayerHabitsTab({ player }) {
  const api = useMemo(() => coachPlayerHabitsApi(player.id), [player.id])
  return <HabitHistory queryKey={['progress', 'player-habits', player.id]} fetchHistory={api.history} />
}
