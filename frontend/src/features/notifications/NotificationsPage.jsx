import { useMemo, useState } from 'react'
import { Box, Button, CircularProgress, MenuItem, Paper, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePortal } from '../../app/AuthProvider'
import { PageHeader } from '../../components'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import useFormat from '../../hooks/useFormat'
import { notificationsApi } from './api'
import NotificationItem from './NotificationItem'
import useNotificationActions from './useNotificationActions'

function dayLabel(iso, t, f) {
  const d = new Date(iso)
  const now = new Date()
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (d.toDateString() === now.toDateString()) return t('notifications.today')
  if (d.toDateString() === y.toDateString()) return t('notifications.yesterday')
  return f.formatDate(iso, { dateStyle: 'full' })
}

export default function NotificationsPage() {
  const { t } = useTranslation()
  const f = useFormat()
  const { current } = usePortal()
  const [scope, setScope] = useState('all')
  const [type, setType] = useState('')
  const { open, readAll, remove } = useNotificationActions()
  const params = { unread: scope === 'unread' ? 1 : undefined, type: type || undefined, per_page: 20 }

  const q = useInfiniteQuery({
    queryKey: ['notifications', 'list', params],
    queryFn: ({ pageParam }) => notificationsApi.list({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta?.current_page < last.meta?.last_page ? last.meta.current_page + 1 : undefined),
    placeholderData: keepPreviousData,
  })
  const types = useQuery({ queryKey: ['notifications', 'types'], queryFn: () => notificationsApi.preferences(), staleTime: 5 * 60 * 1000 })

  const items = useMemo(() => q.data?.pages.flatMap((p) => p.data) || [], [q.data])
  const unread = q.data?.pages[0]?.meta?.unread_count ?? 0
  const groups = useMemo(() => {
    const out = []
    items.forEach((it) => {
      const label = dayLabel(it.created_at, t, f)
      const last = out[out.length - 1]
      if (last && last.label === label) last.items.push(it)
      else out.push({ label, items: [it] })
    })
    return out
  }, [items, t, f])

  return (
    <>
      <PageHeader
        title={t('notifications.title')} subtitle={unread ? t('notifications.unreadCount', { count: unread }) : t('notifications.allCaughtUp')}
        actions={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" color="inherit" startIcon={<TuneRoundedIcon />} component={RouterLink} to={`/${current}/settings/notifications`}>{t('notifications.preferences')}</Button>
            <Button variant="contained" startIcon={<DoneAllRoundedIcon />} disabled={!unread || readAll.isPending} onClick={() => readAll.mutate()}>{t('notifications.markAllRead')}</Button>
          </Stack>
        }
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }} alignItems={{ sm: 'center' }}>
        <ToggleButtonGroup exclusive size="small" value={scope} onChange={(_, v) => v && setScope(v)} aria-label={t('notifications.filter')}>
          <ToggleButton value="all">{t('notifications.all')}</ToggleButton>
          <ToggleButton value="unread">{t('notifications.unread')}</ToggleButton>
        </ToggleButtonGroup>
        <TextField select size="small" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 220 }} label={t('notifications.type')}>
          <MenuItem value="">{t('notifications.allTypes')}</MenuItem>
          {(types.data?.events || []).map((e) => <MenuItem key={e.event} value={e.event}>{e.description}</MenuItem>)}
        </TextField>
      </Stack>

      {q.isLoading ? (
        <Paper variant="outlined" sx={{ borderRadius: 4, p: 2 }}><Stack spacing={2}>{[0, 1, 2, 3, 4].map((i) => <Stack key={i} direction="row" spacing={1.5}><Skeleton variant="rounded" width={38} height={38} /><Box sx={{ flex: 1 }}><Skeleton width="60%" /><Skeleton width="90%" /></Box></Stack>)}</Stack></Paper>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : items.length === 0 ? (
        <EmptyState icon={<NotificationsNoneRoundedIcon />} title={scope === 'unread' || type ? t('notifications.noMatches') : t('notifications.empty')} description={scope === 'unread' || type ? t('notifications.noMatchesText') : t('notifications.emptyText')} action={scope === 'unread' || type ? { label: t('notifications.clearFilters'), onClick: () => { setScope('all'); setType('') } } : undefined} />
      ) : (
        <Stack spacing={2.5} sx={{ opacity: q.isPlaceholderData ? 0.6 : 1 }}>
          {groups.map((g) => (
            <Box key={g.label}>
              <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700, px: 0.5 }}>{g.label}</Typography>
              <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden', mt: 0.5 }}>
                {g.items.map((it, i) => (
                  <Box key={it.id} sx={{ borderTop: i ? '1px solid' : 'none', borderColor: 'divider' }}>
                    <NotificationItem item={it} onOpen={open} onDelete={(n) => remove.mutate(n.id)} />
                  </Box>
                ))}
              </Paper>
            </Box>
          ))}
          {q.hasNextPage && (
            <Button onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage} sx={{ alignSelf: 'center' }} startIcon={q.isFetchingNextPage ? <CircularProgress size={14} /> : null}>{t('notifications.loadMore')}</Button>
          )}
        </Stack>
      )}
    </>
  )
}
