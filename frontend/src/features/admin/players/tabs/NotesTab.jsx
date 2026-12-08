import { useState } from 'react'
import { Box, Button, IconButton, Stack, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded'
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import StickyNote2RoundedIcon from '@mui/icons-material/StickyNote2Rounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../../app/ConfirmProvider'
import { useToast } from '../../../../app/ToastProvider'
import SectionCard from '../../../../components/display/SectionCard'
import UserAvatar from '../../../../components/display/UserAvatar'
import EmptyState from '../../../../components/feedback/EmptyState'
import ErrorState from '../../../../components/feedback/ErrorState'
import { TableSkeleton } from '../../../../components/feedback/LoadingState'
import useFormat from '../../../../hooks/useFormat'

/** Private coach notes (never shown to the player). Uses /coach/players/{id}/notes. */
export default function NotesTab({ player, api }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatRelative, formatDateTime } = useFormat()
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)
  const key = ['coach', 'players', player.id, 'notes']
  const q = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam = 1 }) => api.notes.list(player.id, { page: pageParam, per_page: 20 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l?.meta && l.meta.current_page < l.meta.last_page ? l.meta.current_page + 1 : undefined),
  })
  const invalidate = () => qc.invalidateQueries({ queryKey: key })
  const create = useMutation({
    mutationFn: () => api.notes.create(player.id, { body: draft.trim() }),
    onSuccess: () => {
      setDraft('')
      toast.success(t('admin.notes.added'))
      invalidate()
    },
    onError: (e) => toast.error(e),
  })
  const update = useMutation({
    mutationFn: ({ id, data }) => api.notes.update(player.id, id, data),
    onSuccess: () => {
      setEditing(null)
      invalidate()
    },
    onError: (e) => toast.error(e),
  })
  const remove = async (n) => {
    if (!(await confirm({ title: t('admin.notes.deleteTitle'), destructive: true, consequence: t('admin.notes.deleteConsequence') }))) return
    try {
      await api.notes.remove(player.id, n.id)
      toast.success(t('admin.common.deleted'))
      invalidate()
    } catch (e) {
      toast.error(e)
    }
  }
  const notes = (q.data?.pages || []).flatMap((p) => p.data || []).sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))

  return (
    <SectionCard icon={<StickyNote2RoundedIcon fontSize="small" />} title={t('admin.players.tabs.notes')} subtitle={<Stack direction="row" spacing={0.5} alignItems="center" component="span"><LockRoundedIcon sx={{ fontSize: 14 }} /><span>{t('admin.notes.private')}</span></Stack>}>
      <Box sx={{ p: 1.5, mb: 2, borderRadius: 3, border: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.sunken }}>
        <TextField fullWidth multiline minRows={2} placeholder={t('admin.notes.placeholder')} value={draft} onChange={(e) => setDraft(e.target.value)} inputProps={{ maxLength: 10000 }} variant="standard" slotProps={{ input: { disableUnderline: true } }}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && draft.trim() && create.mutate()} />
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">{t('admin.notes.shortcut')}</Typography>
          <Button size="small" variant="contained" disabled={!draft.trim() || create.isPending} onClick={() => create.mutate()}>{t('admin.notes.add')}</Button>
        </Stack>
      </Box>
      {q.isLoading && <TableSkeleton rows={3} columns={2} />}
      {q.isError && <ErrorState compact error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !notes.length && <EmptyState compact icon={<StickyNote2RoundedIcon />} title={t('admin.notes.emptyTitle')} description={t('admin.notes.emptyText')} />}
      <Stack spacing={1.25}>
        {notes.map((n) => (
          <Box key={n.id} sx={{ p: 1.5, borderRadius: 3, border: `1px solid ${n.is_pinned ? alpha(theme.palette.warning.main, 0.4) : theme.fc.border}`, bgcolor: n.is_pinned ? alpha(theme.palette.warning.main, 0.05) : 'transparent' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <UserAvatar user={n.author} size={26} />
              <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>{n.author?.name || '—'}</Typography>
              <Tooltip title={formatDateTime(n.created_at)}><Typography variant="caption" color="text.secondary">{formatRelative(n.created_at)}</Typography></Tooltip>
              {n.can_edit && (
                <>
                  <Tooltip title={n.is_pinned ? t('admin.notes.unpin') : t('admin.notes.pin')}>
                    <IconButton size="small" onClick={() => update.mutate({ id: n.id, data: { is_pinned: !n.is_pinned } })} aria-label={t('admin.notes.pin')}>
                      {n.is_pinned ? <PushPinRoundedIcon fontSize="small" color="warning" /> : <PushPinOutlinedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                  <IconButton size="small" onClick={() => setEditing({ id: n.id, body: n.body })} aria-label={t('common.edit')}><EditRoundedIcon fontSize="small" /></IconButton>
                  <IconButton size="small" color="error" onClick={() => remove(n)} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
                </>
              )}
            </Stack>
            {editing?.id === n.id ? (
              <Box sx={{ mt: 1 }}>
                <TextField fullWidth multiline minRows={2} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} autoFocus />
                <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 1 }}>
                  <Button size="small" color="inherit" onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
                  <Button size="small" variant="contained" disabled={!editing.body.trim() || update.isPending} onClick={() => update.mutate({ id: n.id, data: { body: editing.body.trim() } })}>{t('common.save')}</Button>
                </Stack>
              </Box>
            ) : (
              <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>{n.body}</Typography>
            )}
          </Box>
        ))}
      </Stack>
      {q.hasNextPage && <Button size="small" sx={{ mt: 1.5 }} onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>{t('admin.common.loadMore')}</Button>}
    </SectionCard>
  )
}
