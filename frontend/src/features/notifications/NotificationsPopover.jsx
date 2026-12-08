import { Badge, Box, Button, IconButton, Popover, Skeleton, Stack, Typography } from '@mui/material'
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePortal } from '../../app/AuthProvider'
import ErrorState from '../../components/feedback/ErrorState'
import { notificationsApi } from './api'
import NotificationItem from './NotificationItem'
import useNotificationActions from './useNotificationActions'

/**
 * Bell + dropdown with the latest notifications. Not wired into the shell yet:
 * `<NotificationsPopover />` is self-contained (polls the unread count every 60s).
 */
export default function NotificationsPopover() {
  const { t } = useTranslation()
  const { current } = usePortal()
  const [anchor, setAnchor] = useState(null)
  const close = () => setAnchor(null)
  const { open, readAll } = useNotificationActions({ onNavigate: close })
  const count = useQuery({ queryKey: ['notifications', 'unread-count'], queryFn: notificationsApi.unreadCount, refetchInterval: 60000, retry: false })
  const n = typeof count.data === 'object' ? count.data?.count : count.data
  const list = useQuery({ queryKey: ['notifications', 'popover'], queryFn: () => notificationsApi.list({ per_page: 6 }), enabled: Boolean(anchor) })
  const rows = list.data?.data || []
  return (
    <>
      <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('notifications.title')} aria-haspopup="true">
        <Badge color="error" badgeContent={n || 0} max={99}>{n ? <NotificationsRoundedIcon /> : <NotificationsNoneRoundedIcon />}</Badge>
      </IconButton>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { width: 380, maxWidth: 'calc(100vw - 24px)', borderRadius: 4 } } }}>
        <Stack direction="row" alignItems="center" sx={{ px: 2, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ flex: 1, fontWeight: 800 }}>{t('notifications.title')}</Typography>
          <Button size="small" disabled={!n || readAll.isPending} onClick={() => readAll.mutate()}>{t('notifications.markAllRead')}</Button>
        </Stack>
        <Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
          {list.isLoading ? <Stack spacing={1.5} sx={{ p: 2 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={52} />)}</Stack>
            : list.isError ? <ErrorState compact error={list.error} onRetry={list.refetch} />
            : rows.length === 0 ? <Typography color="text.secondary" textAlign="center" sx={{ py: 5 }}>{t('notifications.allCaughtUp')}</Typography>
            : rows.map((it) => <NotificationItem key={it.id} item={it} onOpen={open} dense />)}
        </Box>
        <Box sx={{ p: 1, borderTop: '1px solid', borderColor: 'divider', textAlign: 'center' }}>
          <Button size="small" component={RouterLink} to={`/${current}/notifications`} onClick={close}>{t('notifications.viewAll')}</Button>
        </Box>
      </Popover>
    </>
  )
}
