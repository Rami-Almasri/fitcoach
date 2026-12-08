import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Tab, Tabs, TextField } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../app/AuthProvider'
import { useToast } from '../../app/ToastProvider'
import { messagingApi } from './api'
import ContactPicker from './ContactPicker'

/** New direct chat (pick a contact) or, for staff, a new group chat. */
export default function NewConversationDialog({ open, onClose, onCreated, initialTab = 'direct' }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const canGroup = useCan(['portal.coach', 'portal.admin'])
  const [tab, setTab] = useState(initialTab)
  const [title, setTitle] = useState('')
  const [members, setMembers] = useState([])
  const [titleError, setTitleError] = useState('')

  const done = (conv) => {
    qc.invalidateQueries({ queryKey: ['messaging', 'conversations'] })
    setMembers([]); setTitle('')
    onCreated(conv)
  }
  const direct = useMutation({ mutationFn: (c) => messagingApi.startDirect(c.id), onSuccess: done, onError: (e) => toast.error(e) })
  const group = useMutation({
    mutationFn: () => messagingApi.createGroup({ title: title.trim(), user_ids: members.map((m) => m.id) }),
    onSuccess: (c) => { toast.success(t('messaging.created')); done(c) },
    onError: (e) => { setTitleError(e?.errors?.title?.[0] || ''); toast.error(e) },
  })
  const toggle = (c) => setMembers((m) => (m.some((x) => x.id === c.id) ? m.filter((x) => x.id !== c.id) : [...m, c]))

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="newconv-title">
      <DialogTitle id="newconv-title">{tab === 'group' ? t('messaging.newGroup') : t('messaging.newChat')}</DialogTitle>
      <DialogContent>
        {canGroup && (
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }} variant="fullWidth">
            <Tab value="direct" label={t('messaging.newChat')} />
            <Tab value="group" label={t('messaging.newGroup')} />
          </Tabs>
        )}
        {tab === 'direct' ? (
          <ContactPicker onPick={(c) => direct.mutate(c)} />
        ) : (
          <Stack spacing={2}>
            <TextField label={t('messaging.groupTitle')} value={title} onChange={(e) => { setTitle(e.target.value); setTitleError('') }} error={Boolean(titleError)} helperText={titleError} size="small" required slotProps={{ htmlInput: { maxLength: 120 } }} />
            {members.length > 0 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {members.map((m) => <Chip key={m.id} label={m.name} size="small" onDelete={() => toggle(m)} />)}
              </Box>
            )}
            <ContactPicker multiple staffOnly selected={members} onToggle={toggle} />
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>{t('messaging.cancel')}</Button>
        {tab === 'group' && (
          <Button variant="contained" disabled={!title.trim() || members.length === 0 || group.isPending} onClick={() => group.mutate()}>{t('messaging.create')}</Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
