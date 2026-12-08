import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography } from '@mui/material'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import UserAvatar from '../../../components/display/UserAvatar'
import { useToast } from '../../../app/ToastProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import useFormat from '../../../hooks/useFormat'
import { checkInFormsApi, coachPlayersLookup } from '../api'
import '../i18n'

/** Assign a check-in form to players + manage existing assignments. */
export default function AssignDialog({ form, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatDate } = useFormat()
  const [players, setPlayers] = useState([])
  const [start, setStart] = useState('')
  const open = Boolean(form)
  const list = useQuery({ queryKey: ['progress', 'assignments', form?.id], queryFn: () => checkInFormsApi.assignments(form.id, { per_page: 50 }), enabled: open })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['progress', 'assignments'] }); qc.invalidateQueries({ queryKey: ['progress', 'forms'] }) }
  const assign = useMutation({
    mutationFn: () => checkInFormsApi.assign(form.id, { player_ids: players.map((p) => p.value), start_date: start || undefined }),
    onSuccess: () => { toast.success(t('progress.checkins.assigned')); setPlayers([]); setStart(''); refresh() },
    onError: (e) => toast.error(e),
  })
  const unassign = async (a) => {
    if (!(await confirm({ title: t('progress.checkins.unassignTitle'), description: a.player?.name, destructive: true }))) return
    try { await checkInFormsApi.unassign(a.id); refresh() } catch (e) { toast.error(e) }
  }
  const rows = list.data?.data || []
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('progress.checkins.assignTitle', { name: form?.name })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <AsyncAutocomplete multiple label={t('progress.checkins.players')} queryKey={['progress', 'players-lookup']} fetcher={coachPlayersLookup} value={players} onChange={setPlayers} />
          <TextField type="date" size="small" label={t('progress.checkins.startDate')} value={start} onChange={(e) => setStart(e.target.value)} InputLabelProps={{ shrink: true }} helperText={t('progress.checkins.startDateHint')} />
          <Box>
            <Typography variant="eyebrow" color="text.secondary">{t('progress.checkins.currentAssignments')}</Typography>
            {rows.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('progress.checkins.noAssignments')}</Typography> : rows.map((a) => (
              <Stack key={a.id} direction="row" alignItems="center" spacing={1.5} sx={{ py: 0.75 }}>
                <UserAvatar name={a.player?.name} src={a.player?.avatar_url} size={32} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{a.player?.name}</Typography>
                  {a.next_due_at && <Typography variant="caption" color="text.secondary">{t('progress.checkins.nextDue', { date: formatDate(a.next_due_at, { dateStyle: 'medium' }) })}</Typography>}
                </Box>
                {a.active === false && <Chip size="small" label={t('progress.inactive')} />}
                <IconButton size="small" color="error" aria-label={t('progress.checkins.unassign')} onClick={() => unassign(a)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
              </Stack>
            ))}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>{t('common.close')}</Button>
        <Button variant="contained" disabled={!players.length || assign.isPending} onClick={() => assign.mutate()}>{t('progress.checkins.assign')}</Button>
      </DialogActions>
    </Dialog>
  )
}
