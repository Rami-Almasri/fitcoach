import { useEffect, useState } from 'react'
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material'
import dayjs from 'dayjs'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import AsyncAutocomplete from '../../../components/inputs/AsyncAutocomplete'
import { useToast } from '../../../app/ToastProvider'
import { calendarApi, coachPlayersLookup } from '../api'
import '../i18n'

const FMT = 'YYYY-MM-DDTHH:mm'

/** Create an appointment. Coach: picks the player; player: books with their coach. 422s (overlap / availability) render inline. */
export default function AppointmentDialog({ open, onClose, portal, initialDate }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const coach = portal === 'coach'
  const [player, setPlayer] = useState(null)
  const [typeId, setTypeId] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [override, setOverride] = useState(false)
  const [errors, setErrors] = useState({})
  const types = useQuery({ queryKey: ['progress', 'appointment-types'], queryFn: calendarApi.appointmentTypes, enabled: open, staleTime: 300000 })

  useEffect(() => {
    if (!open) return
    const base = (initialDate ? dayjs(initialDate) : dayjs()).hour(9).minute(0).second(0)
    setStart(base.format(FMT)); setEnd(base.add(1, 'hour').format(FMT))
    setPlayer(null); setTypeId(''); setLocation(''); setNotes(''); setOverride(false); setErrors({})
  }, [open, initialDate])

  const pickType = (id) => {
    setTypeId(id)
    const ty = (types.data || []).find((x) => x.id === id)
    if (ty?.duration_minutes && start) setEnd(dayjs(start).add(ty.duration_minutes, 'minute').format(FMT))
  }
  const create = useMutation({
    mutationFn: () => {
      const body = { appointment_type_id: typeId || null, starts_at: dayjs(start).toISOString(), notes: notes || null }
      if (!coach) return calendarApi.createPlayer(body)
      return calendarApi.createCoach({ ...body, player_id: player?.value, ends_at: end ? dayjs(end).toISOString() : null, location: location || null, ...(override ? { override_availability: true } : {}) })
    },
    onSuccess: () => { toast.success(t('progress.calendar.created')); qc.invalidateQueries({ queryKey: ['progress', 'calendar'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); onClose() },
    onError: (e) => {
      if (e?.status === 422 && e.errors) setErrors(Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])))
      else toast.error(e)
    },
  })
  const fieldErr = (k) => errors[k]
  const conflict = errors.starts_at || errors.ends_at

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={(e) => { e.preventDefault(); setErrors({}); create.mutate() }}>
        <DialogTitle>{t(coach ? 'progress.calendar.newAppointment' : 'progress.calendar.book')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {conflict && <Alert severity="warning">{conflict}</Alert>}
            {errors.coach_id && <Alert severity="error">{errors.coach_id}</Alert>}
            {coach && <AsyncAutocomplete label={t('progress.checkins.player')} required queryKey={['progress', 'players-lookup']} fetcher={coachPlayersLookup} value={player} onChange={setPlayer} error={Boolean(fieldErr('player_id'))} helperText={fieldErr('player_id')} />}
            <TextField select size="small" label={t('progress.calendar.type')} value={typeId} onChange={(e) => pickType(e.target.value)} error={Boolean(fieldErr('appointment_type_id'))} helperText={fieldErr('appointment_type_id')}>
              <MenuItem value="">{t('progress.calendar.noType')}</MenuItem>
              {(types.data || []).map((x) => <MenuItem key={x.id} value={x.id}>{x.name}{x.duration_minutes ? ` · ${x.duration_minutes} ${t('progress.calendar.min')}` : ''}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth size="small" type="datetime-local" label={t('progress.calendar.starts')} value={start} onChange={(e) => setStart(e.target.value)} InputLabelProps={{ shrink: true }} required error={Boolean(errors.starts_at)} />
              {coach && <TextField fullWidth size="small" type="datetime-local" label={t('progress.calendar.ends')} value={end} onChange={(e) => setEnd(e.target.value)} InputLabelProps={{ shrink: true }} error={Boolean(errors.ends_at)} />}
            </Stack>
            {coach && <TextField size="small" label={t('progress.calendar.location')} value={location} onChange={(e) => setLocation(e.target.value)} inputProps={{ maxLength: 255 }} />}
            <TextField size="small" multiline minRows={2} label={t('progress.measurements.note')} value={notes} onChange={(e) => setNotes(e.target.value)} />
            {coach && conflict && <FormControlLabel control={<Checkbox checked={override} onChange={(e) => setOverride(e.target.checked)} />} label={t('progress.calendar.override')} />}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={create.isPending || (coach && !player)}>{t(coach ? 'progress.calendar.create' : 'progress.calendar.requestBooking')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
