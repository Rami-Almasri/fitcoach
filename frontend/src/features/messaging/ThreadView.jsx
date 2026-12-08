import { Fragment, useMemo, useState } from 'react'
import { Box, Button, CircularProgress, IconButton, Skeleton, Stack, Tooltip, Typography } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import NotificationsOffRoundedIcon from '@mui/icons-material/NotificationsOffRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import UserAvatar from '../../components/display/UserAvatar'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { flipInRtl } from '../../components/rtl'
import useFormat from '../../hooks/useFormat'
import { messagingApi } from './api'
import Composer from './Composer'
import GroupDialog from './GroupDialog'
import MessageBubble from './MessageBubble'
import useThread from './useThread'

const CLUSTER_MS = 5 * 60 * 1000
const dayKey = (iso) => new Date(iso).toDateString()

export function conversationAvatar(conv) {
  if (conv.type === 'group') return null
  return conv.participants?.find((p) => !p.is_me) || null
}

function DaySeparator({ iso }) {
  const { t } = useTranslation()
  const { formatDate } = useFormat()
  const d = new Date(iso)
  const now = new Date()
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const label = d.toDateString() === now.toDateString() ? t('messaging.today') : d.toDateString() === y.toDateString() ? t('messaging.yesterday') : formatDate(iso, { dateStyle: 'medium' })
  return (
    <Stack alignItems="center" sx={{ my: 2, position: 'sticky', top: 4, zIndex: 1 }}>
      <Typography variant="caption" sx={{ px: 1.5, py: 0.25, borderRadius: 4, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', color: 'text.secondary', fontWeight: 600 }}>{label}</Typography>
    </Stack>
  )
}

export default function ThreadView({ conversation, onBack }) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const [editing, setEditing] = useState(null)
  const [details, setDetails] = useState(false)
  const me = conversation.participants?.find((p) => p.is_me)
  const others = conversation.participants?.filter((p) => !p.is_me) || []
  const th = useThread(conversation.id, me?.last_read_message_id)
  const isGroup = conversation.type === 'group'
  const other = conversationAvatar(conversation)

  const muteMut = useMutation({
    mutationFn: () => messagingApi.mute(conversation.id, !conversation.muted),
    onSuccess: () => {
      toast.success(conversation.muted ? t('messaging.unmutedToast') : t('messaging.mutedToast'))
      qc.invalidateQueries({ queryKey: ['messaging', 'conversations'] })
    },
    onError: (e) => toast.error(e),
  })

  const items = useMemo(() => [...th.messages, ...th.pending], [th.messages, th.pending])
  const lastMineId = useMemo(() => [...th.messages].reverse().find((m) => m.is_mine && !m.is_deleted)?.id, [th.messages])
  const readers = (id) => others.filter((p) => (p.last_read_message_id || 0) >= id)

  const onDelete = async (m) => {
    if (await confirm({ title: t('messaging.deleteConfirm'), description: t('messaging.deleteConfirmText'), destructive: true, confirmText: t('messaging.delete') })) th.remove(m)
  }
  const onCopy = async (m) => {
    try { await navigator.clipboard.writeText(m.body); toast.success(t('messaging.copied')) } catch { /* clipboard unavailable */ }
  }

  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: { xs: 1, md: 2 }, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', minHeight: 64 }}>
        {onBack && (
          <IconButton onClick={onBack} aria-label={t('messaging.back')} edge="start"><ArrowBackRoundedIcon sx={flipInRtl} /></IconButton>
        )}
        {isGroup ? (
          <Box sx={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'action.selected', flexShrink: 0 }}><GroupsRoundedIcon /></Box>
        ) : (
          <UserAvatar name={other?.name || conversation.display_title} src={other?.avatar_url} size={40} />
        )}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, lineHeight: 1.2 }}>{conversation.display_title}</Typography>
          {isGroup && <Typography variant="caption" color="text.secondary" noWrap>{t('messaging.members', { count: conversation.participants?.length || 0 })}</Typography>}
        </Box>
        <Tooltip title={conversation.muted ? t('messaging.unmute') : t('messaging.mute')}>
          <IconButton onClick={() => muteMut.mutate()} disabled={muteMut.isPending} aria-label={conversation.muted ? t('messaging.unmute') : t('messaging.mute')}>
            {conversation.muted ? <NotificationsOffRoundedIcon /> : <NotificationsNoneRoundedIcon />}
          </IconButton>
        </Tooltip>
        {isGroup && (
          <Tooltip title={t('messaging.details')}><IconButton onClick={() => setDetails(true)} aria-label={t('messaging.details')}><InfoOutlinedIcon /></IconButton></Tooltip>
        )}
      </Stack>

      <Box ref={th.scrollRef} onScroll={th.onScroll} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: { xs: 1.5, md: 3 }, py: 1, overscrollBehavior: 'contain' }}>
        {th.state.status === 'loading' && (
          <Stack spacing={1.5} sx={{ py: 2 }} aria-busy>
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={44} width={`${40 + ((i * 17) % 35)}%`} sx={{ alignSelf: i % 2 ? 'flex-end' : 'flex-start', borderRadius: 4 }} />)}
          </Stack>
        )}
        {th.state.status === 'error' && <ErrorState compact error={th.state.error} title={t('messaging.loadFailed')} onRetry={th.loadInitial} />}
        {th.state.status === 'ready' && (
          <>
            <Stack alignItems="center" sx={{ py: 1 }}>
              {th.state.loadingOlder ? (
                <Stack direction="row" spacing={1} alignItems="center"><CircularProgress size={14} /><Typography variant="caption" color="text.secondary">{t('messaging.loadingOlder')}</Typography></Stack>
              ) : th.state.hasMore ? (
                <Button size="small" onClick={th.loadOlder}>{t('messaging.loadOlder')}</Button>
              ) : items.length > 0 ? (
                <Typography variant="caption" color="text.disabled">{t('messaging.startOfConversation')}</Typography>
              ) : null}
            </Stack>
            {items.length === 0 && <EmptyState compact icon={<ForumRoundedIcon />} title={t('messaging.noMessages')} description={t('messaging.noMessagesText')} />}
            {items.map((m, i) => {
              const prev = items[i - 1]
              const next = items[i + 1]
              const sameCluster = (a, b) => a && b && a.is_mine === b.is_mine && (a.sender?.id ?? 0) === (b.sender?.id ?? 0) && dayKey(a.created_at) === dayKey(b.created_at) && Math.abs(new Date(b.created_at) - new Date(a.created_at)) < CLUSTER_MS
              const first = !sameCluster(prev, m)
              const last = !sameCluster(m, next)
              const newDay = !prev || dayKey(prev.created_at) !== dayKey(m.created_at)
              const seen = m.id ? readers(m.id) : []
              const seenLabel = m.id && m.id === lastMineId && seen.length ? (isGroup ? t('messaging.seenBy', { names: seen.slice(0, 3).map((p) => p.name.split(' ')[0]).join(', ') + (seen.length > 3 ? ` +${seen.length - 3}` : '') }) : t('messaging.seen')) : null
              return (
                <Fragment key={m.localId || m.id}>
                  {newDay && <DaySeparator iso={m.created_at} />}
                  <MessageBubble
                    message={m} first={first} last={last} showSender={isGroup}
                    receipt={seen.length ? 'seen' : 'sent'} seenLabel={seenLabel}
                    onEdit={setEditing} onDelete={onDelete} onCopy={onCopy} onRetry={th.retry} onDiscard={th.discard}
                  />
                </Fragment>
              )
            })}
          </>
        )}
      </Box>

      <Composer
        autoFocusKey={conversation.id}
        disabled={th.state.status === 'error'}
        editing={editing}
        onCancelEdit={() => setEditing(null)}
        onSend={th.send}
        onSaveEdit={(m, body) => { setEditing(null); if (body !== m.body) th.edit(m, body) }}
      />
      {isGroup && details && <GroupDialog conversation={conversation} onClose={() => setDetails(false)} />}
    </Stack>
  )
}
