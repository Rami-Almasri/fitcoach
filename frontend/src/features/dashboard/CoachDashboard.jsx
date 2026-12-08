import { Box, Button, Chip, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import RingProgress from '../../components/display/RingProgress'
import SectionCard from '../../components/display/SectionCard'
import StatCard from '../../components/display/StatCard'
import UserAvatar from '../../components/display/UserAvatar'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../components/feedback/LoadingState'
import useFormat from '../../hooks/useFormat'
import AlertRow from '../progress/alerts/AlertRow'
import { WelcomeHero, useDashboard, useDashboardTitle } from './DashboardShell'
import '../progress/i18n'

const isNum = (v) => typeof v === 'number'

/** Coach command center (GET /coach/dashboard). Null sections are hidden. */
export default function CoachDashboard() {
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const { formatNumber, formatDateTime, formatRelative } = useFormat()
  useDashboardTitle()
  const query = useDashboard('coach')
  const d = query.data || {}
  const w = d.workouts_today
  const pct = w && w.scheduled ? (w.completed / w.scheduled) * 100 : 0

  const ring = w ? (
    <Stack direction="row" spacing={2.5} alignItems="center">
      <RingProgress value={pct} size={112} thickness={10} label={w.scheduled ? `${w.completed}/${w.scheduled}` : '—'} aria-label={t('progress.cdash.workoutsToday')} />
      <Box>
        <Typography variant="eyebrow" color="text.secondary">{t('progress.cdash.workoutsToday')}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>{w.scheduled ? t('progress.cdash.workoutsTodayCaption', { done: w.completed, total: w.scheduled }) : t('progress.cdash.noWorkouts')}</Typography>
      </Box>
    </Stack>
  ) : null

  const stats = []
  if (d.players) stats.push({ key: 'players', label: t('progress.cdash.players'), value: formatNumber(d.players.total), icon: <GroupsRoundedIcon />, color: 'primary', footer: t('progress.cdash.activeCount', { n: d.players.active }), hint: d.players.active_last_7_days !== undefined ? t('progress.cdash.active7', { n: d.players.active_last_7_days }) : null, to: '/coach/players' })
  if (isNum(d.missed_this_week)) stats.push({ key: 'missed', label: t('progress.cdash.missed'), value: formatNumber(d.missed_this_week), icon: <EventBusyRoundedIcon />, color: d.missed_this_week > 0 ? 'warning' : 'success', hint: t('progress.cdash.missedHint') })
  if (d.pending_check_ins) stats.push({ key: 'checkins', label: t('progress.cdash.checkInsToReview'), value: formatNumber(d.pending_check_ins.to_review), icon: <FactCheckRoundedIcon />, color: 'secondary', hint: d.pending_check_ins.overdue ? t('progress.cdash.overdue', { n: d.pending_check_ins.overdue }) : null, to: '/coach/check-ins' })
  if (isNum(d.prs_this_week)) stats.push({ key: 'prs', label: t('progress.cdash.prs'), value: formatNumber(d.prs_this_week), icon: <EmojiEventsRoundedIcon />, color: 'success' })
  if (isNum(d.low_compliance_count)) stats.push({ key: 'low', label: t('progress.cdash.lowCompliance'), value: formatNumber(d.low_compliance_count), icon: <TrendingDownRoundedIcon />, color: d.low_compliance_count > 0 ? 'error' : 'success', hint: t('progress.cdash.lowComplianceHint'), to: '/coach/alerts' })

  let body
  if (query.isLoading) body = <CardsSkeleton count={4} />
  else if (query.isError) body = <SectionCard><ErrorState error={query.error} onRetry={() => query.refetch()} compact /></SectionCard>
  else {
    const alerts = d.alerts
    body = (
      <Stack spacing={3}>
        {stats.length > 0 && (
          <Grid container spacing={2}>
            {stats.map((s) => (
              <Grid key={s.key} size={{ xs: 6, md: 4, lg: 12 / Math.min(stats.length, 5) }}>
                <StatCard
                  label={s.label} value={s.value} icon={s.icon} color={s.color}
                  footer={(s.footer || s.hint) ? <Typography variant="caption" color="text.secondary">{[s.footer, s.hint].filter(Boolean).join(' · ')}</Typography> : undefined}
                  onClick={s.to ? () => navigate(s.to) : undefined}
                />
              </Grid>
            ))}
          </Grid>
        )}
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={2.5}>
              {alerts && (
                <SectionCard
                  title={t('progress.cdash.alertsTitle')}
                  subtitle={alerts.total ? t('progress.alerts.total', { n: alerts.total }) : undefined}
                  action={<Button size="small" component={RouterLink} to="/coach/alerts">{t('progress.cdash.viewAlerts')}</Button>}
                >
                  <Box sx={{ mt: 2 }}>
                    {alerts.top?.length ? (
                      <Stack spacing={1}>{alerts.top.map((a, i) => <AlertRow key={`${a.type}-${a.player?.id}-${i}`} alert={a} dense />)}</Stack>
                    ) : (
                      <EmptyState compact icon={<CheckCircleRoundedIcon />} title={t('progress.cdash.alertsEmpty')} description={t('progress.cdash.alertsEmptyText')} />
                    )}
                  </Box>
                </SectionCard>
              )}
              {Array.isArray(d.recent_check_ins) && (
                <SectionCard title={t('progress.cdash.recentCheckIns')} action={<Button size="small" component={RouterLink} to="/coach/check-ins">{t('progress.cdash.openCheckIns')}</Button>}>
                  <Box sx={{ mt: 1.5 }}>
                    {d.recent_check_ins.length === 0 ? (
                      <EmptyState compact icon={<FactCheckRoundedIcon />} title={t('progress.cdash.noCheckIns')} />
                    ) : d.recent_check_ins.map((c) => (
                      <Stack key={c.id} direction="row" spacing={1.5} alignItems="center" component={RouterLink} to={`/coach/check-ins/${c.id}`} sx={{ py: 1.25, textDecoration: 'none', color: 'text.primary', borderTop: `1px solid ${theme.fc.border}`, '&:first-of-type': { borderTop: 0 } }}>
                        <UserAvatar name={c.player?.name} src={c.player?.avatar_url} size={36} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{c.player?.name}</Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>{c.form?.name} · {c.submitted_at ? formatRelative(c.submitted_at) : ''}</Typography>
                        </Box>
                        <Chip size="small" color={c.status === 'reviewed' ? 'success' : 'warning'} variant="outlined" label={c.status === 'reviewed' ? t('progress.cdash.reviewed') : t('progress.cdash.submitted')} />
                      </Stack>
                    ))}
                  </Box>
                </SectionCard>
              )}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={2.5}>
              {Array.isArray(d.upcoming_appointments) && (
                <SectionCard title={t('progress.cdash.appointments')} action={<Button size="small" component={RouterLink} to="/coach/calendar">{t('progress.cdash.openCalendar')}</Button>}>
                  <Box sx={{ mt: 1.5 }}>
                    {d.upcoming_appointments.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('progress.cdash.noAppointments')}</Typography>
                    ) : d.upcoming_appointments.map((a) => {
                      const c = a.type?.color || theme.fc.brand.secondary
                      return (
                        <Stack key={a.id} direction="row" spacing={1.5} alignItems="center" sx={{ py: 1.25 }}>
                          <Box sx={{ width: 4, alignSelf: 'stretch', borderRadius: 2, bgcolor: c }} />
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{a.player?.name}</Typography>
                            <Typography variant="caption" color="text.secondary" noWrap>{a.type?.name} · {formatDateTime(a.starts_at, { dateStyle: 'medium', timeStyle: 'short' })}</Typography>
                          </Box>
                          <Chip size="small" sx={{ bgcolor: alpha(c, 0.14), color: 'text.primary' }} label={a.status} />
                        </Stack>
                      )
                    })}
                  </Box>
                </SectionCard>
              )}
              {Array.isArray(d.recent_messages) && (
                <SectionCard title={t('progress.cdash.messages')} action={<Button size="small" component={RouterLink} to="/coach/messages">{t('progress.cdash.openMessages')}</Button>}>
                  <Box sx={{ mt: 1.5 }}>
                    {d.recent_messages.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{t('progress.cdash.noMessages')}</Typography>
                    ) : d.recent_messages.map((m) => (
                      <Stack key={m.id} direction="row" spacing={1.5} sx={{ py: 1.25 }}>
                        <UserAvatar name={m.sender?.name} size={34} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{m.sender?.name} <Typography component="span" variant="caption" color="text.secondary">· {formatRelative(m.created_at)}</Typography></Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{m.body}</Typography>
                        </Box>
                      </Stack>
                    ))}
                  </Box>
                </SectionCard>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Stack>
    )
  }

  return (
    <Stack spacing={3}>
      <WelcomeHero eyebrow={t('shell.portals.coach')} subtitle={t('progress.cdash.subtitle')} aside={ring} />
      {body}
    </Stack>
  )
}
