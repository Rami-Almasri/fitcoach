import { Box, IconButton, Stack, Tooltip, Typography, alpha } from '@mui/material'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import ChatBubbleRoundedIcon from '@mui/icons-material/ChatBubbleRounded'
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../hooks/useFormat'

const ICONS = [['workout', FitnessCenterRoundedIcon], ['program', FitnessCenterRoundedIcon], ['pr', EmojiEventsRoundedIcon], ['badge', EmojiEventsRoundedIcon], ['challenge', EmojiEventsRoundedIcon], ['message', ChatBubbleRoundedIcon], ['announcement', CampaignRoundedIcon], ['payment', PaymentsRoundedIcon], ['membership', CardMembershipRoundedIcon], ['checkin', FactCheckRoundedIcon]]
export const iconFor = (event = '') => ICONS.find(([p]) => event === p || event.startsWith(`${p}.`))?.[1] || NotificationsRoundedIcon

/** One notification row. `dense` is used by the popover. */
export default function NotificationItem({ item, onOpen, onDelete, dense = false }) {
  const { t } = useTranslation()
  const { formatRelative } = useFormat()
  const Icon = iconFor(item.event)
  const unread = !item.read_at
  return (
    <Stack
      direction="row" spacing={1.5} alignItems="flex-start"
      sx={{ position: 'relative', px: dense ? 1.5 : 2, py: dense ? 1.25 : 1.75, bgcolor: unread ? (th) => alpha(th.palette.primary.main, 0.06) : 'transparent', '&:hover': { bgcolor: 'action.hover' }, '&:hover .n-del, &:focus-within .n-del': { opacity: 1 } }}
    >
      <Box
        component="button" type="button" onClick={() => onOpen(item)}
        sx={{ all: 'unset', cursor: 'pointer', display: 'flex', gap: 1.5, flex: 1, minWidth: 0, alignItems: 'flex-start', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', borderRadius: 1 } }}
      >
        <Box sx={{ width: 38, height: 38, borderRadius: 2.5, flexShrink: 0, display: 'grid', placeItems: 'center', color: unread ? 'primary.main' : 'text.secondary', bgcolor: (th) => alpha(unread ? th.palette.primary.main : th.palette.text.primary, 0.1) }}><Icon fontSize="small" /></Box>
        <Box sx={{ minWidth: 0, flex: 1, textAlign: 'start' }}>
          <Typography sx={{ fontWeight: unread ? 700 : 500, fontSize: 14.5, lineHeight: 1.35 }}>{item.title}</Typography>
          {item.body && <Typography variant="body2" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: dense ? 2 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.body}</Typography>}
          <Typography variant="caption" color={unread ? 'primary.main' : 'text.disabled'} sx={{ fontWeight: 600 }}>{formatRelative(item.created_at)}</Typography>
        </Box>
        {unread && <Box aria-label={t('notifications.unread')} sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: 'primary.main', mt: 1, flexShrink: 0 }} />}
      </Box>
      {onDelete && (
        <Tooltip title={t('notifications.delete')}>
          <IconButton className="n-del" size="small" onClick={() => onDelete(item)} aria-label={t('notifications.delete')} sx={{ opacity: { xs: 0.7, md: 0 }, transition: 'opacity .15s' }}><CloseRoundedIcon fontSize="small" /></IconButton>
        </Tooltip>
      )}
    </Stack>
  )
}
