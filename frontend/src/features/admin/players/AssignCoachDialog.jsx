import { useState } from 'react'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Typography } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import UserAvatar from '../../../components/display/UserAvatar'
import { coachesApi, playersApi } from '../api'

export const coachOption = (c) => ({ value: c.id, label: c.name, raw: c })
export const fetchCoaches = (search) => coachesApi.list({ search, per_page: 20, filter: { status: 'active' } })

/**
 * Assign (or unassign) a coach for one or many players.
 * @param {{ open: boolean, ids: number[], names?: string[], current?: {id,name}|null, api?: object, onClose: () => void, onDone?: () => void }} props
 */
export default function AssignCoachDialog({ open, ids = [], names = [], current = null, api = playersApi, silent = false, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [coach, setCoach] = useState(current ? { value: current.id, label: current.name } : null)
  const [force, setForce] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const single = ids.length === 1

  const submit = async (unassign = false) => {
    setBusy(true)
    setError(null)
    try {
      const coachId = unassign ? null : coach?.value ?? null
      if (single) await api.assignCoach(ids[0], coachId, force)
      else await api.bulk({ action: 'assign_coach', ids, coach_id: coachId })
      if (!silent) toast.success(coachId ? t('admin.players.coachAssigned') : t('admin.players.coachUnassigned'))
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['coach'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      onDone?.()
      onClose()
    } catch (e) {
      const fieldMsg = e?.errors && Object.values(e.errors)[0]
      setError(Array.isArray(fieldMsg) ? fieldMsg[0] : e?.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" TransitionProps={{ onEnter: () => { setCoach(current ? { value: current.id, label: current.name } : null); setError(null); setForce(false) } }}>
      <DialogTitle>{single ? t('admin.players.assignCoachFor', { name: names[0] || '' }) : t('admin.players.assignCoachMany', { count: ids.length })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <AsyncAutocomplete
            label={t('admin.players.coach')}
            fetcher={fetchCoaches}
            mapOption={coachOption}
            queryKey={['admin', 'coaches', 'options']}
            value={coach}
            onChange={setCoach}
            textFieldProps={{ autoFocus: true }}
          />
          {coach?.raw && (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <UserAvatar user={coach.raw} size={32} />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{coach.raw.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {coach.raw.specialization || ''} {coach.raw.max_clients ? `· ${coach.raw.players_count ?? 0}/${coach.raw.max_clients}` : ''}
                </Typography>
              </Box>
            </Stack>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {single && error && (
            <FormControlLabel control={<Checkbox checked={force} onChange={(e) => setForce(e.target.checked)} />} label={t('admin.players.forceAssign')} />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        {(current || !single) && (
          <Button color="error" onClick={() => submit(true)} disabled={busy} sx={{ marginInlineEnd: 'auto' }}>
            {t('admin.players.unassign')}
          </Button>
        )}
        <Button color="inherit" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={() => submit(false)} disabled={busy || !coach}>{t('admin.players.assign')}</Button>
      </DialogActions>
    </Dialog>
  )
}
