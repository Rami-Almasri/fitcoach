import { useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, useCan } from '../../app/AuthProvider'
import adminNav from '../../routes/nav/adminNav'
import useFormat from '../../hooks/useFormat'
import StatCard from '../../components/display/StatCard'
import SectionCard from '../../components/display/SectionCard'
import UserAvatar from '../../components/display/UserAvatar'
import Timeline from '../../components/display/Timeline'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../components/feedback/LoadingState'
import { AreaChartCard } from '../../components/charts'
import { flipInRtl } from '../../components/rtl'
import { QuickLinks, WelcomeHero, useDashboardTitle } from './DashboardShell'
import GymSwitcher from '../admin/shared/GymSwitcher'
import { CapacityBar } from '../admin/shared/ui'
import { useAuditItem } from '../admin/audit/AuditTimeline'
import OnboardingCard from '../admin/mygym/OnboardingCard'
import AssignCoachDialog from '../admin/players/AssignCoachDialog'
import { dashboardApi } from '../admin/api'

const KNOWN = ['totals', 'players_growth', 'recent_activity', 'pending_actions', 'alerts']
const ALERT_ICON = { error: ErrorOutlineRoundedIcon, warning: WarningAmberRoundedIcon, info: InfoOutlinedIcon }
const ALERT_LINK = {
  'gym.trial_ending': '/admin/my-gym',
  'gym.onboarding_incomplete': '/admin/my-gym',
  'players.without_coach': '/admin/players?f_coach_id=none',
  'players.inactive': '/admin/players',
  'coaches.suspended_with_players': '/admin/coaches?f_status=suspended',
  'system.failed_jobs': '/admin/system-health',
}

/** % change between the last 4 weeks and the 4 weeks before (null when not computable). */
function windowDelta(series, key) {
  if (!Array.isArray(series) || series.length < 8) return undefined
  const sum = (a) => a.reduce((s, x) => s + (Number(x[key]) || 0), 0)
  const cur = sum(series.slice(-4))
  const prev = sum(series.slice(-8, -4))
  if (!prev) return undefined
  return Math.round(((cur - prev) / prev) * 100)
}

function AlertsCard({ alerts }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate } = useFormat()
  if (!Array.isArray(alerts)) return null
  return (
    <SectionCard title={t('admin.dashboard.alerts')} icon={<WarningAmberRoundedIcon fontSize="small" />} sx={{ height: '100%' }}>
      {alerts.length === 0 ? (
        <EmptyState compact icon={<VerifiedRoundedIcon />} title={t('admin.dashboard.allClear')} description={t('admin.dashboard.allClearText')} />
      ) : (
        <Stack spacing={1}>
          {alerts.map((a, i) => {
            const color = theme.palette[a.level === 'error' ? 'error' : a.level === 'warning' ? 'warning' : 'info'].main
            const Icon = ALERT_ICON[a.level] || InfoOutlinedIcon
            const params = { ...(a.params || {}) }
            if (params.date) params.date = formatDate(params.date)
            const to = ALERT_LINK[a.code]
            return (
              <Box key={`${a.code}-${i}`} component={to ? RouterLink : 'div'} to={to} sx={{ display: 'flex', gap: 1.25, alignItems: 'center', p: 1.25, borderRadius: 2.5, textDecoration: 'none', color: 'text.primary', bgcolor: alpha(color, 0.07), border: `1px solid ${alpha(color, 0.22)}`, '&:hover': to ? { bgcolor: alpha(color, 0.12) } : {} }}>
                <Icon sx={{ color, fontSize: 20 }} />
                <Typography variant="body2" sx={{ flex: 1, fontWeight: 550 }}>
                  {t(`admin.alerts.${a.code.replace(/\./g, '_')}`, { ...params, defaultValue: a.code })}
                </Typography>
                {to && <ArrowForwardRoundedIcon fontSize="small" sx={{ color: 'text.secondary', ...flipInRtl }} />}
              </Box>
            )
          })}
        </Stack>
      )}
    </SectionCard>
  )
}

function PendingActions({ pending, onAssign }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatRelative } = useFormat()
  const canAssign = useCan('players.assign_coach')
  if (!pending) return null
  const pw = pending.players_without_coach || { count: 0, items: [] }
  const cc = pending.coaches_at_capacity || { count: 0, items: [] }
  const row = { display: 'flex', alignItems: 'center', gap: 1.25, py: 1, borderTop: `1px solid ${theme.fc.border}` }
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard
          title={t('admin.dashboard.withoutCoach')}
          icon={<PersonAddAlt1RoundedIcon fontSize="small" />}
          action={<Chip size="small" color={pw.count ? 'warning' : 'default'} label={pw.count} className="fc-num" />}
          sx={{ height: '100%' }}
        >
          {pw.items?.length ? (
            <Box>
              {pw.items.map((p) => (
                <Box key={p.id} sx={row}>
                  <UserAvatar name={p.name} src={p.avatar_url} size={32} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" component={RouterLink} to={`/admin/players/${p.id}`} sx={{ fontWeight: 600, color: 'text.primary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }} noWrap>{p.name}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{t('admin.dashboard.joined', { when: formatRelative(p.created_at) })}</Typography>
                  </Box>
                  {canAssign && <Button size="small" variant="outlined" onClick={() => onAssign(p)}>{t('admin.players.assign')}</Button>}
                </Box>
              ))}
              {pw.count > pw.items.length && (
                <Button size="small" component={RouterLink} to="/admin/players?f_coach_id=none" sx={{ mt: 1 }} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
                  {t('admin.dashboard.viewAll', { count: pw.count })}
                </Button>
              )}
            </Box>
          ) : (
            <EmptyState compact icon={<TaskAltRoundedIcon />} title={t('admin.dashboard.everyoneCoached')} />
          )}
        </SectionCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <SectionCard title={t('admin.dashboard.atCapacity')} icon={<SportsRoundedIcon fontSize="small" />} action={<Chip size="small" color={cc.count ? 'error' : 'default'} label={cc.count} className="fc-num" />} sx={{ height: '100%' }}>
          {cc.items?.length ? (
            <Box>
              {cc.items.map((c) => (
                <Box key={c.id} sx={row}>
                  <UserAvatar name={c.name} src={c.avatar_url} size={32} />
                  <Typography variant="body2" component={RouterLink} to={`/admin/coaches/${c.id}`} sx={{ flex: 1, fontWeight: 600, color: 'text.primary', textDecoration: 'none' }} noWrap>{c.name}</Typography>
                  <CapacityBar value={c.assigned_players} max={c.max_clients} compact />
                </Box>
              ))}
            </Box>
          ) : (
            <EmptyState compact icon={<TaskAltRoundedIcon />} title={t('admin.dashboard.capacityOk')} />
          )}
        </SectionCard>
      </Grid>
    </Grid>
  )
}

function ActivityCard({ items }) {
  const { t } = useTranslation()
  const toItem = useAuditItem()
  const canAudit = useCan('audit.view')
  if (!Array.isArray(items)) return null
  return (
    <SectionCard
      title={t('admin.dashboard.activity')}
      icon={<HistoryRoundedIcon fontSize="small" />}
      action={canAudit ? <Button size="small" component={RouterLink} to="/admin/audit-logs">{t('admin.dashboard.openAudit')}</Button> : null}
      sx={{ height: '100%' }}
    >
      {items.length ? <Timeline dense items={items.slice(0, 8).map(toItem)} /> : <EmptyState compact icon={<HistoryRoundedIcon />} title={t('admin.audit.emptyTitle')} />}
    </SectionCard>
  )
}

/** Generic renderer for future widgets shaped `{ value }` (others are skipped). */
function ExtraWidgets({ widgets }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const extras = Object.entries(widgets || {}).filter(([k, v]) => !KNOWN.includes(k) && v && typeof v === 'object' && !Array.isArray(v) && (typeof v.value === 'number' || typeof v.value === 'string'))
  if (!extras.length) return null
  return (
    <Grid container spacing={2}>
      {extras.map(([k, v]) => (
        <Grid key={k} size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard label={v.label || t(`admin.widgets.${k}`, { defaultValue: k.replace(/_/g, ' ') })} value={typeof v.value === 'number' ? formatNumber(v.value) : v.value} unit={v.unit} delta={v.delta} sparkline={v.trend} icon={<InsightsRoundedIcon />} color="info" />
        </Grid>
      ))}
    </Grid>
  )
}

/** Admin landing page — bento layout fed by GET /admin/dashboard widgets. */
export default function AdminDashboard() {
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { formatNumber, formatDate, formatRelative } = useFormat()
  const canGym = useCan('gyms.view')
  useDashboardTitle()
  const q = useQuery({ queryKey: ['dashboard', 'admin', 'widgets'], queryFn: dashboardApi.get, refetchInterval: 120000 })
  const [assigning, setAssigning] = useState(null)

  const data = q.data || {}
  const w = data.widgets || {}
  const tot = w.totals || {}
  const series = w.players_growth?.series || []
  const platform = data.scope === 'platform'
  const chartData = series.map((s) => ({ ...s, label: formatDate(s.week_start, { month: 'short', day: 'numeric' }) }))

  const tiles = w.totals
    ? [
        { key: 'players', value: tot.players, icon: <GroupsRoundedIcon />, color: 'primary', hero: true, spark: series.map((s) => s.total_players), delta: windowDelta(series, 'new_players'), sub: t('admin.dashboard.activeOf', { n: formatNumber(tot.active_players ?? 0) }) },
        { key: 'new_players_30d', value: tot.new_players_30d, icon: <PersonAddAlt1RoundedIcon />, color: 'secondary', spark: series.map((s) => s.new_players) },
        { key: 'coaches', value: tot.coaches, icon: <SportsRoundedIcon />, color: 'info', sub: t('admin.dashboard.activeOf', { n: formatNumber(tot.active_coaches ?? 0) }) },
        { key: 'suspended', value: (tot.suspended_players ?? 0) + (tot.suspended_coaches ?? 0), icon: <BoltRoundedIcon />, color: (tot.suspended_players || tot.suspended_coaches) ? 'warning' : 'success', sub: t('admin.dashboard.suspendedSplit', { players: tot.suspended_players ?? 0, coaches: tot.suspended_coaches ?? 0 }) },
      ]
    : []
  const platformTiles = platform && tot.gyms !== undefined
    ? [
        { key: 'gyms', value: tot.gyms, icon: <ApartmentRoundedIcon />, color: 'secondary' },
        { key: 'active_gyms', value: tot.active_gyms, icon: <PublicRoundedIcon />, color: 'success' },
      ]
    : []

  return (
    <Stack spacing={3}>
      <WelcomeHero
        eyebrow={platform ? t('admin.dashboard.platformScope') : user?.gym?.name || t('shell.portals.admin')}
        subtitle={t('dashboard.adminSubtitle')}
        aside={
          <Stack spacing={1} alignItems={{ md: 'flex-end' }}>
            <GymSwitcher />
            {data.generated_at && (
              <Typography variant="caption" color="text.secondary">{t('admin.dashboard.updated', { when: formatRelative(data.generated_at) })}</Typography>
            )}
          </Stack>
        }
      />

      {q.isLoading && <CardsSkeleton count={4} />}
      {q.isError && (
        <SectionCard>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </SectionCard>
      )}

      {q.isSuccess && (
        <>
          {tiles.length > 0 && (
            <Grid container spacing={2}>
              {tiles.map((s, i) => (
                <Grid key={s.key} size={{ xs: 12, sm: 6, lg: i === 0 ? 4.5 : 2.5 }}>
                  <StatCard
                    label={t(`admin.totals.${s.key}`)}
                    value={formatNumber(s.value ?? 0)}
                    icon={s.icon}
                    color={s.color}
                    variant={s.hero ? 'hero' : 'default'}
                    delta={s.delta}
                    deltaLabel={s.delta !== undefined ? t('admin.dashboard.vsPrev4w') : undefined}
                    sparkline={s.spark}
                    footer={s.sub ? <Typography variant="caption" color="text.secondary">{s.sub}</Typography> : undefined}
                    onClick={s.key === 'coaches' ? () => navigate('/admin/coaches') : s.key === 'players' ? () => navigate('/admin/players') : undefined}
                  />
                </Grid>
              ))}
            </Grid>
          )}

          {platformTiles.length > 0 && (
            <Box sx={{ p: 2, borderRadius: 4, border: `1px dashed ${alpha(theme.fc.brand.secondary, 0.4)}`, bgcolor: alpha(theme.fc.brand.secondary, 0.04) }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
                <Box sx={{ minWidth: 200 }}>
                  <Typography variant="eyebrow" color="secondary.main">{t('admin.common.platform')}</Typography>
                  <Typography variant="body2" color="text.secondary">{t('admin.dashboard.platformHint')}</Typography>
                </Box>
                <Grid container spacing={2} sx={{ flex: 1 }}>
                  {platformTiles.map((s) => (
                    <Grid key={s.key} size={{ xs: 6 }}>
                      <StatCard label={t(`admin.totals.${s.key}`)} value={formatNumber(s.value ?? 0)} icon={s.icon} color={s.color} onClick={() => navigate('/admin/gyms')} />
                    </Grid>
                  ))}
                </Grid>
              </Stack>
            </Box>
          )}

          <Grid container spacing={2}>
            {w.players_growth && (
              <Grid size={{ xs: 12, lg: 8 }}>
                <AreaChartCard
                  title={t('admin.dashboard.growth')}
                  subtitle={t('admin.dashboard.growthHint')}
                  data={chartData}
                  xKey="label"
                  height={280}
                  series={[
                    { key: 'total_players', label: t('admin.dashboard.totalPlayers'), color: theme.fc.brand.primary },
                    { key: 'new_players', label: t('admin.dashboard.newPlayers'), color: theme.fc.brand.secondary },
                  ]}
                  valueFormatter={(v) => formatNumber(v)}
                />
              </Grid>
            )}
            <Grid size={{ xs: 12, lg: w.players_growth ? 4 : 12 }}>
              <AlertsCard alerts={w.alerts} />
            </Grid>
          </Grid>

          <PendingActions pending={w.pending_actions} onAssign={setAssigning} />

          <Grid container spacing={2}>
            {Array.isArray(w.recent_activity) && (
              <Grid size={{ xs: 12, lg: 7 }}>
                <ActivityCard items={w.recent_activity} />
              </Grid>
            )}
            {!platform && canGym && (
              <Grid size={{ xs: 12, lg: Array.isArray(w.recent_activity) ? 5 : 12 }}>
                <OnboardingCard hideWhenComplete compact />
              </Grid>
            )}
          </Grid>

          <ExtraWidgets widgets={w} />
        </>
      )}

      <QuickLinks nav={adminNav} exclude={['dashboard']} />
      <AssignCoachDialog open={Boolean(assigning)} ids={assigning ? [assigning.id] : []} names={assigning ? [assigning.name] : []} onClose={() => setAssigning(null)} onDone={() => q.refetch()} />
    </Stack>
  )
}
