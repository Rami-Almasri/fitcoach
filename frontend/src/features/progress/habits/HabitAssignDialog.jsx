import { useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import { useToast } from '../../../app/ToastProvider'
import { coachHabitsApi, coachPlayersLookup } from '../api'
import '../i18n'

export default function HabitAssignDialog({ habit, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [players, setPlayers] = useState([])
  const [target, setTarget] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const m = useMutation({
    mutationFn: () => coachHabitsApi.assign(habit.id, { player_ids: players.map((p) => p.value), target_override: target === '' ? undefined : Number(target), start_date: start || undefined, end_date: end || undefined }),
    onSuccess: () => { toast.success(t('progress.habits.assigned')); qc.invalidateQueries({ queryKey: ['progress', 'habits'] }); setPlayers([]); onClose() },
    onError: (e) => toast.error(e),
  })
  return (
    <Dialog open={Boolean(habit)} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('progress.habits.assignTitle', { name: habit?.name })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <AsyncAutocomplete multiple label={t('progress.checkins.players')} queryKey={['progress', 'players-lookup']} fetcher={coachPlayersLookup} value={players} onChange={setPlayers} />
          <TextField type="number" size="small" label={t('progress.habits.targetOverride', { unit: habit?.unit || '' })} value={target} onChange={(e) => setTarget(e.target.value)} helperText={t('progress.habits.targetOverrideHint', { target: habit?.target_value ?? '—' })} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField fullWidth type="date" size="small" label={t('progress.habits.startDate')} value={start} onChange={(e) => setStart(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField fullWidth type="date" size="small" label={t('progress.habits.endDate')} value={end} onChange={(e) => setEnd(e.target.value)} InputLabelProps={{ shrink: true }} />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={!players.length || m.isPending} onClick={() => m.mutate()}>{t('progress.checkins.assign')}</Button>
      </DialogActions>
    </Dialog>
  )
}
