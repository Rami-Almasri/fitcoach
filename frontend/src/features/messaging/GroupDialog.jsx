import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, List, ListItem, ListItemAvatar, ListItemText, Stack, TextField, Tooltip, Typography } from '@mui/material'
import PersonRemoveRoundedIcon from '@mui/icons-material/PersonRemoveRounded'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import UserAvatar from '../../components/display/UserAvatar'
import { messagingApi } from './api'
import ContactPicker from './ContactPicker'

/** Group details: rename, members (add / remove for group admins), leave. */
export default function GroupDialog({ conversation, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [title, setTitle] = useState(conversation.title || conversation.display_title || '')
  const [adding, setAdding] = useState(false)
  const [picked, setPicked] = useState([])
  const refresh = () => qc.invalidateQueries({ queryKey: ['messaging', 'conversations'] })
  // Router-relative path (works under a basename): /{portal}/messages
  const { pathname } = useLocation()
  const base = pathname.split('/').slice(0, 3).join('/')
  const admin = conversation.is_admin
  const me = conversation.participants.find((p) => p.is_me)

  const rename = useMutation({ mutationFn: () => messagingApi.rename(conversation.id, title.trim()), onSuccess: () => { toast.success(t('messaging.renamed')); refresh() }, onError: (e) => toast.error(e) })
  const add = useMutation({ mutationFn: () => messagingApi.addParticipants(conversation.id, picked.map((p) => p.id)), onSuccess: () => { toast.success(t('messaging.added')); setPicked([]); setAdding(false); refresh() }, onError: (e) => toast.error(e) })
  const remove = useMutation({ mutationFn: (uid) => messagingApi.removeParticipant(conversation.id, uid), onSuccess: () => { refresh() }, onError: (e) => toast.error(e) })

  const leave = async () => {
    if (!(await confirm({ title: t('messaging.leaveConfirm'), description: t('messaging.leaveText'), destructive: true, confirmText: t('messaging.leave') }))) return
    try {
      await messagingApi.removeParticipant(conversation.id, me.user_id)
      toast.success(t('messaging.left'))
      refresh()
      onClose()
      navigate(base)
    } catch (e) { toast.error(e) }
  }
  const toggle = (c) => setPicked((p) => (p.some((x) => x.id === c.id) ? p.filter((x) => x.id !== c.id) : [...p, c]))

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="group-title">
      <DialogTitle id="group-title">{t('messaging.details')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          {admin && (
            <Stack direction="row" spacing={1}>
              <TextField size="small" fullWidth label={t('messaging.groupTitle')} value={title} onChange={(e) => setTitle(e.target.value)} />
              <Button variant="outlined" disabled={!title.trim() || title.trim() === conversation.title || rename.isPending} onClick={() => rename.mutate()}>{t('messaging.save')}</Button>
            </Stack>
          )}
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">{t('messaging.participants')}</Typography>
              {admin && <Button size="small" onClick={() => setAdding((a) => !a)}>{adding ? t('messaging.cancel') : t('messaging.addMembers')}</Button>}
            </Stack>
            {adding ? (
              <Stack spacing={1.5} sx={{ mt: 1 }}>
                {picked.length > 0 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>{picked.map((m) => <Chip key={m.id} size="small" label={m.name} onDelete={() => toggle(m)} />)}</Box>}
                <ContactPicker multiple staffOnly selected={picked} onToggle={toggle} excludeIds={conversation.participants.map((p) => p.user_id)} />
                <Button variant="contained" disabled={!picked.length || add.isPending} onClick={() => add.mutate()}>{t('messaging.add')}</Button>
              </Stack>
            ) : (
              <List dense>
                {conversation.participants.map((p) => (
                  <ListItem key={p.user_id} disableGutters secondaryAction={admin && !p.is_me ? (
                    <Tooltip title={t('messaging.remove')}><IconButton edge="end" size="small" aria-label={t('messaging.remove')} onClick={() => remove.mutate(p.user_id)}><PersonRemoveRoundedIcon fontSize="small" /></IconButton></Tooltip>
                  ) : null}>
                    <ListItemAvatar><UserAvatar name={p.name} src={p.avatar_url} size={34} /></ListItemAvatar>
                    <ListItemText primary={<Stack direction="row" spacing={1} alignItems="center"><span>{p.name}</span>{p.role === 'admin' && <Chip size="small" label={t('messaging.admin')} />}{p.is_me && <Chip size="small" variant="outlined" label={t('messaging.you')} />}</Stack>} />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
        <Button color="error" onClick={leave}>{t('messaging.leave')}</Button>
        <Button color="inherit" onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  )
}
