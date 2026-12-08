import { useState } from 'react'
import { Badge, Box, Button, IconButton, InputAdornment, Skeleton, Stack, TextField, Tooltip, Typography } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import NotificationsOffRoundedIcon from '@mui/icons-material/NotificationsOffRounded'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../../components/display/UserAvatar'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import useDebounce from '../../hooks/useDebounce'
import useFormat from '../../hooks/useFormat'
import { messagingApi } from './api'
import { conversationAvatar } from './ThreadView'

export function useConversations(search) {
  return useQuery({
    queryKey: ['messaging', 'conversations', search || ''],
    queryFn: () => messagingApi.conversations({ search: search || undefined, per_page: 50 }),
    placeholderData: keepPreviousData,
    refetchInterval: 8000,
  })
}

function shortTime(iso, f) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return f.formatTime(iso)
  if (now - d < 6 * 864e5) return f.formatDate(iso, { weekday: 'short' })
  return f.formatDate(iso, { day: 'numeric', month: 'short' })
}

function Row({ conv, active, onSelect }) {
  const { t } = useTranslation()
  const f = useFormat()
  const me = conv.participants?.find((p) => p.is_me)
  const last = conv.last_message
  const other = conversationAvatar(conv)
  let preview = last?.preview
  if (!preview && last) preview = last.type === 'image' ? t('messaging.photo') : t('messaging.attachment')
  if (last && me && last.sender_id === me.user_id) preview = `${t('messaging.you')}: ${preview}`
  const unread = conv.unread_count > 0
  return (
    <Box
      component="button" type="button" onClick={() => onSelect(conv)} aria-current={active ? 'true' : undefined}
      sx={{
        all: 'unset', boxSizing: 'border-box', width: '100%', display: 'flex', gap: 1.5, alignItems: 'center', px: 1.5, py: 1.25, cursor: 'pointer', borderRadius: 3,
        bgcolor: active ? 'action.selected' : 'transparent', '&:hover': { bgcolor: active ? 'action.selected' : 'action.hover' }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
      }}
    >
      {conv.type === 'group' ? (
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'action.selected', flexShrink: 0 }}><GroupsRoundedIcon /></Box>
      ) : (
        <UserAvatar name={other?.name || conv.display_title} src={other?.avatar_url} size={48} />
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="baseline">
          <Typography noWrap sx={{ flex: 1, fontWeight: unread ? 800 : 600, fontSize: 15 }}>{conv.display_title}</Typography>
          <Typography variant="caption" className="fc-num" color={unread ? 'primary.main' : 'text.secondary'} sx={{ flexShrink: 0, fontWeight: unread ? 700 : 400 }}>{shortTime(conv.last_message_at, f)}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography noWrap variant="body2" color={unread ? 'text.primary' : 'text.secondary'} sx={{ flex: 1, fontWeight: unread ? 600 : 400 }}>{preview || ' '}</Typography>
          {conv.muted && <NotificationsOffRoundedIcon sx={{ fontSize: 15, color: 'text.disabled' }} aria-label={t('messaging.muted')} />}
          {unread && <Badge color="primary" badgeContent={conv.unread_count} max={99} sx={{ '& .MuiBadge-badge': { position: 'static', transform: 'none' }, mx: 1 }} aria-label={t('messaging.unread', { count: conv.unread_count })} />}
        </Stack>
      </Box>
    </Box>
  )
}

export default function ConversationList({ activeId, onSelect, onNew, onNewGroup }) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const term = useDebounce(search, 300)
  const q = useConversations(term)
  const rows = q.data?.data || []
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 1.5, pb: 1 }}>
        <Typography variant="h5" component="h2" sx={{ flex: 1, fontWeight: 800 }}>{t('messaging.title')}</Typography>
        <Tooltip title={t('messaging.newChat')}><IconButton onClick={onNew} aria-label={t('messaging.newChat')} sx={{ bgcolor: 'action.hover' }}><EditNoteRoundedIcon /></IconButton></Tooltip>
      </Stack>
      <Box sx={{ px: 1.5, pb: 1 }}>
        <TextField
          fullWidth size="small" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('messaging.search')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>, sx: { borderRadius: 5 } }, htmlInput: { 'aria-label': t('messaging.search') } }}
        />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 0.75, pb: 1 }} role="list">
        {q.isLoading ? (
          <Stack spacing={1} sx={{ p: 1 }}>{[0, 1, 2, 3, 4].map((i) => <Stack key={i} direction="row" spacing={1.5} alignItems="center"><Skeleton variant="circular" width={48} height={48} /><Box sx={{ flex: 1 }}><Skeleton width="50%" /><Skeleton width="80%" /></Box></Stack>)}</Stack>
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={q.refetch} />
        ) : rows.length === 0 ? (
          term ? (
            <EmptyState compact icon={<SearchRoundedIcon />} title={t('messaging.noResults')} />
          ) : (
            <EmptyState compact icon={<ForumRoundedIcon />} title={t('messaging.noConversations')} description={t('messaging.noConversationsText')} action={{ label: t('messaging.startChat'), onClick: onNew }} secondaryAction={onNewGroup && <Button onClick={onNewGroup}>{t('messaging.newGroup')}</Button>} />
          )
        ) : (
          rows.map((c) => <div role="listitem" key={c.id}><Row conv={c} active={String(c.id) === String(activeId)} onSelect={onSelect} /></div>)
        )}
      </Box>
    </Stack>
  )
}
