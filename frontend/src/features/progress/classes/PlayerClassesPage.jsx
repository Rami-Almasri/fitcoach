import { useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, LinearProgress, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import EventSeatRoundedIcon from '@mui/icons-material/EventSeatRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { playerClassesApi as api } from '../api'
import '../i18n'

function SessionCard({ s, onBook, onCancel, busy }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatDate, formatTime } = useFormat()
  const color = s.class?.color || theme.fc.brand.secondary
  const mine = s.my_booking && s.my_booking.status !== 'cancelled' ? s.my_booking : null
  const full = s.spots_left <= 0
  const pct = s.capacity ? Math.min(100, (s.booked_count / s.capacity) * 100) : 0
  return (
    <SectionCard sx={{ height: '100%', borderInlineStart: `4px solid ${color}` }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="eyebrow" color="text.secondary" className="fc-num">{formatDate(s.starts_at, { weekday: 'long', month: 'short', day: 'numeric' })} · {formatTime(s.starts_at)}–{formatTime(s.ends_at)}</Typography>
          <Typography variant="h5" sx={{ mt: 0.25 }}>{s.class?.name}</Typography>
          <Typography variant="caption" color="text.secondary">{[s.class?.coach?.name, s.class?.location].filter(Boolean).join(' · ')}</Typography>
        </Box>
        <Box>
          <LinearProgress variant="determinate" value={pct} aria-label={t('progress.classes.capacityBar')} sx={{ height: 8, borderRadius: 4, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: full ? theme.palette.error.main : color } }} />
          <Typography variant="caption" color={full ? 'error.main' : 'text.secondary'} sx={{ fontWeight: 600 }}>
            {full ? t('progress.classes.full') : t('progress.classes.spotsLeft', { count: s.spots_left })}{s.waitlist_count > 0 ? ` · ${t('progress.classes.onWaitlist', { count: s.waitlist_count })}` : ''}
          </Typography>
        </Box>
        {mine ? (
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip color={mine.status === 'waitlisted' ? 'warning' : 'success'} label={t(mine.status === 'waitlisted' ? 'progress.classes.youAreWaitlisted' : 'progress.classes.youAreBooked')} />
            <Button size="small" color="error" disabled={busy} onClick={() => onCancel(s)}>{t(mine.status === 'waitlisted' ? 'progress.classes.leaveWaitlist' : 'progress.classes.cancelBooking')}</Button>
          </Stack>
        ) : (
          <Button variant={full ? 'outlined' : 'contained'} disabled={busy} onClick={() => onBook(s)} sx={{ alignSelf: 'flex-start' }}>{t(full ? 'progress.classes.joinWaitlist' : 'progress.classes.book')}</Button>
        )}
      </Stack>
    </SectionCard>
  )
}

/** Player classes: upcoming sessions (book / waitlist / cancel) and my bookings. */
export default function PlayerClassesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatDateTime } = useFormat()
  const [tab, setTab] = useState('upcoming')
  const sessions = useQuery({ queryKey: ['progress', 'my-classes', 'sessions'], queryFn: () => api.sessions({ per_page: 60 }) })
  const mine = useQuery({ queryKey: ['progress', 'my-classes', 'bookings'], queryFn: () => api.bookings({ per_page: 50, filter: { status: 'booked,waitlisted' } }) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['progress', 'my-classes'] })
  const book = useMutation({ mutationFn: (s) => api.book(s.id), onSuccess: (b) => { toast.success(t(b.status === 'waitlisted' ? 'progress.classes.waitlisted' : 'progress.classes.booked')); refresh() }, onError: (e) => toast.error(e) })
  const cancel = useMutation({ mutationFn: (s) => api.cancel(s.id), onSuccess: () => { toast.success(t('progress.classes.cancelled')); refresh() }, onError: (e) => toast.error(e) })
  const onCancel = async (s) => { if (await confirm({ title: t('progress.classes.cancelBookingTitle'), description: s.class?.name, destructive: true })) cancel.mutate(s) }
  const busy = book.isPending || cancel.isPending
  const active = tab === 'upcoming' ? sessions : mine
  const rows = active.data?.data || []
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.classes.playerTitle')} subtitle={t('progress.classes.playerSubtitle')} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="upcoming" label={t('progress.classes.upcomingTab')} />
        <Tab value="mine" label={t('progress.classes.myBookings')} />
      </Tabs>
      {active.isLoading ? <CardsSkeleton count={3} /> : active.isError ? <ErrorState error={active.error} onRetry={() => active.refetch()} /> : rows.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<EventSeatRoundedIcon />} title={t(tab === 'upcoming' ? 'progress.classes.noSessions' : 'progress.classes.noMine')} description={t(tab === 'upcoming' ? 'progress.classes.noUpcomingText' : 'progress.classes.noMineText')} /></SectionCard>
      ) : tab === 'upcoming' ? (
        <Grid container spacing={2}>{rows.map((s) => <Grid key={s.id} size={{ xs: 12, md: 6, xl: 4 }}><SessionCard s={s} busy={busy} onBook={(x) => book.mutate(x)} onCancel={onCancel} /></Grid>)}</Grid>
      ) : (
        <Stack spacing={1.25}>
          {rows.map((b) => (
            <SectionCard key={b.id}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{b.session?.class?.name}</Typography>
                  <Typography variant="caption" color="text.secondary" className="fc-num">{b.session && formatDateTime(b.session.starts_at, { dateStyle: 'medium', timeStyle: 'short' })}</Typography>
                </Box>
                <Chip size="small" color={b.status === 'waitlisted' ? 'warning' : 'success'} label={t(`progress.classes.booking.${b.status}`, { defaultValue: b.status })} />
                {b.session && <Button size="small" color="error" disabled={busy} onClick={() => onCancel(b.session)}>{t('progress.classes.cancelBooking')}</Button>}
              </Stack>
            </SectionCard>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
