import { Stack } from '@mui/material'
import { useCan } from '../../../app/AuthProvider'
import MeasurementHistory from '../measurements/MeasurementHistory'
import MeasurementOverview from '../measurements/MeasurementOverview'
import '../i18n'

/** Coach player-profile tab: measurement trends + history (edit only with progress.manage). */
export default function PlayerMeasurementsTab({ player }) {
  const canManage = useCan('progress.manage')
  const base = `/coach/players/${player.id}`
  return (
    <Stack spacing={3}>
      <MeasurementOverview base={base} />
      <MeasurementHistory base={base} canManage={canManage} />
    </Stack>
  )
}
