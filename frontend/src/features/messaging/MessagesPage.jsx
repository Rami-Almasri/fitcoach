import { useState } from 'react'
import { Box, Paper } from '@mui/material'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePortal } from '../../app/AuthProvider'
import EmptyState from '../../components/feedback/EmptyState'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import ErrorState from '../../components/feedback/ErrorState'
import usePageTitle from '../../hooks/usePageTitle'
import { messagingApi } from './api'
import ConversationList, { useConversations } from './ConversationList'
import NewConversationDialog from './NewConversationDialog'
import ThreadView from './ThreadView'

/** Two-pane inbox. On phones the list and the thread are separate screens (route `:id`). */
export default function MessagesPage() {
  const { t } = useTranslation()
  usePageTitle(t('messaging.title'))
  const [params] = useSearchParams()
  const id = params.get('c')
  const { current } = usePortal()
  const navigate = useNavigate()
  const base = `/${current}/messages`
  const [dialog, setDialog] = useState(null) // 'direct' | 'group'
  const list = useConversations('')
  const fromList = list.data?.data?.find((c) => String(c.id) === String(id))
  const fetched = useQuery({ queryKey: ['messaging', 'conversation', id], queryFn: () => messagingApi.conversation(id), enabled: Boolean(id) && !fromList && !list.isLoading, retry: false })
  const conversation = fromList || fetched.data

  const open = (c) => navigate(`${base}?c=${c.id}`)
  const thread = !id ? (
    <Box sx={{ display: { xs: 'none', md: 'grid' }, height: '100%', placeItems: 'center' }}>
      <EmptyState icon={<ForumRoundedIcon />} title={t('messaging.selectConversation')} description={t('messaging.selectConversationText')} action={{ label: t('messaging.newChat'), onClick: () => setDialog('direct') }} />
    </Box>
  ) : conversation ? (
    <ThreadView key={conversation.id} conversation={conversation} onBack={() => navigate(base)} />
  ) : fetched.isError ? (
    <ErrorState error={fetched.error} onRetry={fetched.refetch} />
  ) : (
    <PageSkeleton />
  )

  return (
    <>
      <Paper variant="outlined" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '340px 1fr', lg: '380px 1fr' }, height: { xs: 'calc(100dvh - 190px)', md: 'calc(100dvh - 160px)' }, minHeight: 420, overflow: 'hidden', borderRadius: 4 }}>
        <Box sx={{ display: { xs: id ? 'none' : 'block', md: 'block' }, borderInlineEndWidth: { xs: 0, md: '1px' }, borderInlineEndStyle: 'solid', borderInlineEndColor: 'divider', minHeight: 0 }}>
          <ConversationList activeId={id} onSelect={open} onNew={() => setDialog('direct')} onNewGroup={() => setDialog('group')} />
        </Box>
        <Box sx={{ display: { xs: id ? 'block' : 'none', md: 'block' }, minHeight: 0, minWidth: 0 }}>{thread}</Box>
      </Paper>
      <NewConversationDialog key={dialog || 'closed'} open={Boolean(dialog)} initialTab={dialog || 'direct'} onClose={() => setDialog(null)} onCreated={(c) => { setDialog(null); open(c) }} />
    </>
  )
}
