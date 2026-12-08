import { useEffect, useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, MenuItem, Stack, TextField } from '@mui/material'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AsyncAutocomplete } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'

/** Invite players (async multi-select) to a challenge. */
export function InviteDialog({ open, challenge, api, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { formatNumber } = useFormat()
  const [players, setPlayers] = useState([])
  const [error, setError] = useState(null)
  useEffect(() => {
    if (open) {
      setPlayers([])
      setError(null)
    }
  }, [open])
  const m = useMutation({
    mutationFn: () => api.invite(challenge.id, players.map((p) => p.value)),
    onSuccess: (res) => {
      toast.success(t('gamification.staff.invitedToast', { n: formatNumber(res?.invited ?? players.length) }))
      onDone?.()
    },
    onError: (e) => {
      const msg = e?.errors?.player_ids?.[0] || Object.values(e?.errors || {})[0]?.[0]
      if (e?.status === 422 && msg) setError(msg)
      else toast.error(e)
    },
  })
  return (
    <Dialog open={open} onClose={m.isPending ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="invite-title">
      <DialogTitle id="invite-title">{t('gamification.staff.invite')}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>{t('gamification.staff.inviteHelp')}</DialogContentText>
        <AsyncAutocomplete
          multiple
          queryKey={['challenge-invite', api.portal]}
          fetcher={(s, ctx) => api.searchPlayers(s, ctx)}
          mapOption={(r) => ({ value: r.id, label: r.name || r.email || `#${r.id}`, raw: r })}
          value={players}
          onChange={(v) => (setPlayers(v || []), setError(null))}
          label={t('gamification.staff.fields.players')}
          error={Boolean(error)}
          helperText={error}
        />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={m.isPending}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={() => m.mutate()} disabled={!players.length || m.isPending}>{m.isPending ? t('common.working') : t('gamification.staff.invite')}</Button>
      </DialogActions>
    </Dialog>
  )
}

/** Manual progress for a custom-metric challenge participant. */
export function ProgressDialog({ open, challenge, participant, api, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const participants = challenge?.top_participants || []
  const [playerId, setPlayerId] = useState('')
  const [progress, setProgress] = useState('')
  const [errors, setErrors] = useState({})
  useEffect(() => {
    if (open) {
      setPlayerId(participant?.player_id ?? participants[0]?.player_id ?? '')
      setProgress(participant ? String(participant.progress ?? '') : '')
      setErrors({})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, participant])
  const m = useMutation({
    mutationFn: () => api.setProgress(challenge.id, { player_id: Number(playerId), progress: Number(progress) }),
    onSuccess: () => {
      toast.success(t('gamification.staff.progressSaved'))
      onDone?.()
    },
    onError: (e) => (e?.status === 422 && Object.keys(e.errors || {}).length ? setErrors(e.errors) : toast.error(e)),
  })
  return (
    <Dialog open={open} onClose={m.isPending ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="progress-title">
      <form onSubmit={(e) => (e.preventDefault(), m.mutate())} noValidate>
        <DialogTitle id="progress-title">{t('gamification.staff.setProgress')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField select label={t('gamification.staff.fields.player')} value={playerId} onChange={(e) => setPlayerId(e.target.value)} error={Boolean(errors.player_id)} helperText={errors.player_id?.[0]} required>
              {participants.map((p) => <MenuItem key={p.player_id} value={p.player_id}>{p.display_name || `#${p.player_id}`}</MenuItem>)}
            </TextField>
            <TextField
              type="number"
              label={t('gamification.staff.fields.progress')}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              error={Boolean(errors.progress)}
              helperText={errors.progress?.[0] || `${t('gamification.challenges.target')}: ${challenge?.target_value ?? ''}`}
              slotProps={{ htmlInput: { min: 0, step: 'any' } }}
              required
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" variant="outlined" onClick={onClose} disabled={m.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={m.isPending || playerId === '' || progress === ''}>{m.isPending ? t('common.saving') : t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
