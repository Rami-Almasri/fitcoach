import { useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import GroupRoundedIcon from '@mui/icons-material/GroupRounded'
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded'
import dayjs from 'dayjs'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../../../components/display/UserAvatar'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { adminClassesApi as api } from '../api'
import '../i18n'

function GenerateDialog({ cls, open, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [days, setDays] = useState([1, 3])
  const [time, setTime] = useState('18:00')
  const [weeks, setWeeks] = useState(8)
  const [start, setStart] = useState('')
  const [cap, setCap] = useState('')
  const [err, setErr] = useState({})
  const m = useMutation({
    mutationFn: () => api.generate(cls.id, { weekdays: days, time, weeks: Number(weeks), start_date: start || undefined, capacity: cap === '' ? undefined : Number(cap) }),
    onSuccess: () => { toast.success(t('progress.classes.generated')); qc.invalidateQueries({ queryKey: ['progress', 'classes'] }); onClose() },
    onError: (e) => (e?.status === 422 && e.errors ? setErr(Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k, v[0]]))) : toast.error(e)),
  })
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t('progress.classes.generate')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>{t('progress.habits.days')}</Typography>
            <ToggleButtonGroup size="small" value={days} onChange={(_, v) => setDays(v)} sx={{ flexWrap: 'wrap' }}>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => <ToggleButton key={d} value={d}>{t(`progress.checkins.weekday.${d}`).slice(0, 3)}</ToggleButton>)}
            </ToggleButtonGroup>
            {err.weekdays && <Typography variant="caption" color="error">{err.weekdays}</Typography>}
          </Box>
          <TextField type="time" size="small" label={t('progress.classes.time')} value={time} onChange={(e) => setTime(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField type="number" size="small" label={t('progress.classes.weeks')} value={weeks} onChange={(e) => setWeeks(e.target.value)} inputProps={{ min: 1, max: 52 }} error={Boolean(err.weeks)} helperText={err.weeks} />
          <TextField type="date" size="small" label={t('progress.habits.startDate')} value={start} onChange={(e) => setStart(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField type="number" size="small" label={t('progress.classes.capacityOverride')} value={cap} onChange={(e) => setCap(e.target.value)} helperText={t('progress.classes.capacityOverrideHint', { n: cls?.capacity })} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={!days.length || m.isPending} onClick={() => m.mutate()}>{t('progress.classes.generate')}</Button>
      </DialogActions>
    </Dialog>
  )
}

const BOOKING_ACTIONS = ['attended', 'no_show']

function BookingsDialog({ session, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['progress', 'classes', 'bookings', session?.id], queryFn: () => api.bookings(session.id, { per_page: 100 }), enabled: Boolean(session) })
  const mark = async (b, status) => {
    try { await api.updateBooking(b.id, b.status === status ? 'booked' : status); qc.invalidateQueries({ queryKey: ['progress', 'classes'] }) } catch (e) { toast.error(e) }
  }
  const rows = q.data?.data || []
  return (
    <Dialog open={Boolean(session)} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('progress.classes.bookings')}</DialogTitle>
      <DialogContent>
        {q.isLoading ? <CardsSkeleton count={2} height={56} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} compact /> : rows.length === 0 ? <EmptyState compact icon={<GroupRoundedIcon />} title={t('progress.classes.noBookings')} /> : rows.map((b) => (
          <Stack key={b.id} direction="row" spacing={1.5} alignItems="center" sx={{ py: 1 }}>
            <UserAvatar name={b.player?.name} src={b.player?.avatar_url} size={34} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{b.player?.name}</Typography>
              <Chip size="small" sx={{ mt: 0.25 }} variant="outlined" label={t(`progress.classes.booking.${b.status}`, { defaultValue: b.status })} color={b.status === 'attended' ? 'success' : b.status === 'no_show' ? 'error' : b.status === 'waitlisted' ? 'warning' : 'default'} />
            </Box>
            {b.status !== 'cancelled' && b.status !== 'waitlisted' && BOOKING_ACTIONS.map((s) => (
              <Button key={s} size="small" variant={b.status === s ? 'contained' : 'outlined'} color={s === 'attended' ? 'success' : 'error'} onClick={() => mark(b, s)}>{t(`progress.classes.mark.${s}`)}</Button>
            ))}
          </Stack>
        ))}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>{t('common.close')}</Button></DialogActions>
    </Dialog>
  )
}

/** Sessions for one class: list, add one, generate recurring, cancel, bookings + attendance. */
export default function SessionsDialog({ cls, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatDateTime } = useFormat()
  const [gen, setGen] = useState(false)
  const [bookings, setBookings] = useState(null)
  const [one, setOne] = useState('')
  const q = useQuery({ queryKey: ['progress', 'classes', 'sessions', cls?.id], queryFn: () => api.sessions(cls.id, { per_page: 60, filter: { starts_at: { from: dayjs().format('YYYY-MM-DD') } } }), enabled: Boolean(cls) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['progress', 'classes'] })
  const cancel = async (s) => {
    if (!(await confirm({ title: t('progress.classes.cancelSessionTitle'), description: t('progress.classes.cancelSessionText'), destructive: true }))) return
    try { await api.updateSession(s.id, { status: 'cancelled' }); toast.success(t('progress.classes.sessionCancelled')); refresh() } catch (e) { toast.error(e) }
  }
  const add = async () => {
    try { await api.addSession(cls.id, { starts_at: dayjs(one).toISOString() }); setOne(''); refresh() } catch (e) { toast.error(e) }
  }
  const rows = q.data?.data || []
  return (
    <>
      <Dialog open={Boolean(cls)} onClose={onClose} fullWidth maxWidth="md">
        <DialogTitle>{t('progress.classes.sessionsTitle', { name: cls?.name })}</DialogTitle>
        <DialogContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2, pt: 0.5 }} alignItems={{ sm: 'center' }}>
            <Button variant="contained" startIcon={<AutorenewRoundedIcon />} onClick={() => setGen(true)}>{t('progress.classes.generate')}</Button>
            <Stack direction="row" spacing={1} sx={{ flex: 1 }}>
              <TextField size="small" fullWidth type="datetime-local" label={t('progress.classes.singleSession')} value={one} onChange={(e) => setOne(e.target.value)} InputLabelProps={{ shrink: true }} />
              <Button startIcon={<AddRoundedIcon />} disabled={!one} onClick={add}>{t('progress.classes.addSession')}</Button>
            </Stack>
          </Stack>
          {q.isLoading ? <CardsSkeleton count={3} height={64} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} compact /> : rows.length === 0 ? (
            <EmptyState compact icon={<EventBusyRoundedIcon />} title={t('progress.classes.noSessions')} description={t('progress.classes.noSessionsText')} action={{ label: t('progress.classes.generate'), onClick: () => setGen(true) }} />
          ) : rows.map((s) => {
            const cancelled = s.status === 'cancelled'
            return (
              <Stack key={s.id} direction="row" spacing={1.5} alignItems="center" sx={{ py: 1.25, borderBottom: 1, borderColor: 'divider', opacity: cancelled ? 0.55 : 1 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} className="fc-num">{formatDateTime(s.starts_at, { dateStyle: 'medium', timeStyle: 'short' })}</Typography>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                    <LinearProgress variant="determinate" value={Math.min(100, (s.booked_count / s.capacity) * 100)} sx={{ width: 100, height: 6, borderRadius: 3 }} aria-label={t('progress.classes.capacityBar')} />
                    <Typography variant="caption" color="text.secondary" className="fc-num">{s.booked_count}/{s.capacity}{s.waitlist_count ? ` · +${s.waitlist_count} ${t('progress.classes.waitlist')}` : ''}</Typography>
                  </Stack>
                </Box>
                {cancelled && <Chip size="small" label={t('progress.calendar.status.cancelled')} />}
                <IconButton aria-label={t('progress.classes.bookings')} onClick={() => setBookings(s)}><GroupRoundedIcon /></IconButton>
                {!cancelled && <Button size="small" color="error" onClick={() => cancel(s)}>{t('progress.classes.cancelSession')}</Button>}
              </Stack>
            )
          })}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>{t('common.close')}</Button></DialogActions>
      </Dialog>
      <GenerateDialog cls={cls} open={gen} onClose={() => setGen(false)} />
      <BookingsDialog session={bookings} onClose={() => setBookings(null)} />
    </>
  )
}
