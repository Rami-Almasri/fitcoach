import { useState } from 'react'
import { Box, Button, Skeleton, Stack, Typography } from '@mui/material'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { StatusChip } from '../../../components'
import { useCan, useFeature } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { membershipsApi } from '../api'
import { MEMBERSHIP_STATUS, daysUntil } from '../constants'
import '../i18n'
import AssignMembershipDialog from '../memberships/AssignMembershipDialog'

const LIVE = ['trial', 'active', 'past_due', 'paused', 'pending']

/**
 * Compact membership badge for the player profile header (`setPlayerMembershipSlot`).
 * Reads `GET /admin/memberships?filter[player_id]=` — admin portal only (coaches have no billing endpoints).
 * @param {{ player: { id, name }, portal: 'admin'|'coach' }} props
 */
export default function PlayerMembershipSlot({ player, portal }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { formatDate } = useFormat()
  const canView = useCan('memberships.view')
  const canManage = useCan('memberships.manage')
  const enabled = useFeature('payments') && portal === 'admin' && canView
  const [assign, setAssign] = useState(false)
  const query = useQuery({
    queryKey: ['admin', 'billing', 'memberships', 'player', player?.id],
    queryFn: () => membershipsApi.list({ filter: { player_id: player.id }, sort: '-created_at', per_page: 5 }),
    enabled: enabled && Boolean(player?.id),
  })

  const shell = (body) => (
    <Stack direction="row" spacing={1.25} alignItems="center">
      <CardMembershipRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{t('billing.slot.label')}</Typography>
        {body}
      </Box>
    </Stack>
  )

  if (!enabled) return shell(<Typography variant="body2" sx={{ fontWeight: 600 }}>—</Typography>)
  if (query.isLoading) return shell(<Skeleton width={120} />)
  const rows = query.data?.data || []
  const m = rows.find((r) => LIVE.includes(r.status)) || rows[0]

  if (!m || !LIVE.includes(m.status)) {
    return (
      <>
        {shell(
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
            <Typography variant="body2" sx={{ fontWeight: 600 }} color="text.secondary">{t('billing.slot.none')}</Typography>
            {canManage && <Button size="small" onClick={() => setAssign(true)}>{t('billing.slot.assign')}</Button>}
          </Stack>,
        )}
        {canManage && (
          <AssignMembershipDialog
            open={assign}
            player={player}
            onClose={() => setAssign(false)}
            onAssigned={() => {
              setAssign(false)
              qc.invalidateQueries({ queryKey: ['admin', 'billing', 'memberships'] })
            }}
          />
        )}
      </>
    )
  }
  const end = m.current_period_end || m.ends_at
  const days = daysUntil(end)
  return shell(
    <Box component={RouterLink} to={`/admin/memberships/${m.id}`} sx={{ color: 'inherit', textDecoration: 'none', display: 'block', '&:hover .fc-slot-name': { textDecoration: 'underline' } }}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography className="fc-slot-name" variant="body2" sx={{ fontWeight: 700 }} noWrap>{m.plan?.name}</Typography>
        <StatusChip status={m.status} map={MEMBERSHIP_STATUS} />
      </Stack>
      {end && (
        <Typography variant="caption" color={days !== null && days <= 7 ? 'warning.main' : 'text.secondary'} sx={{ fontWeight: days !== null && days <= 7 ? 700 : 400 }} className="fc-num">
          {formatDate(end)}{days !== null && days >= 0 ? ` · ${t('billing.common.expiresIn', { count: days })}` : ''}
        </Typography>
      )}
    </Box>,
  )
}
