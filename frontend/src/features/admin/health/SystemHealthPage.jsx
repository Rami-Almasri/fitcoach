import { Box, Button, Card, Grid2 as Grid, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography, alpha, useTheme } from '@mui/material'
import StorageRoundedIcon from '@mui/icons-material/StorageRounded'
import QueueRoundedIcon from '@mui/icons-material/QueueRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import FolderRoundedIcon from '@mui/icons-material/FolderRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import MailRoundedIcon from '@mui/icons-material/MailRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import CodeRoundedIcon from '@mui/icons-material/CodeRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import MonitorHeartRoundedIcon from '@mui/icons-material/MonitorHeartRounded'
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded'
import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import StatusChip from '../../../components/display/StatusChip'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { formatBytes } from '../../../utils/files'
import { AdminPageHeader } from '../shared/ui'
import { HEALTH_STATUS, humanize } from '../shared/constants'
import { systemApi } from '../api'

const ICONS = { database: StorageRoundedIcon, queue: QueueRoundedIcon, cache: BoltRoundedIcon, storage: FolderRoundedIcon, scheduler: ScheduleRoundedIcon, mail: MailRoundedIcon, payments: PaymentsRoundedIcon }
const tone = (s) => (s === 'ok' ? 'success' : s === 'degraded' || s === 'warning' ? 'warning' : 'error')

function Metric({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" sx={{ py: 0.5 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" className="fc-num" sx={{ fontWeight: 650 }}>{value ?? '—'}</Typography>
    </Stack>
  )
}

function CheckCard({ name, check, children }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const c = theme.palette[tone(check?.status)].main
  const Icon = ICONS[name] || ExtensionRoundedIcon
  return (
    <Card sx={{ p: 2.25, height: '100%', position: 'relative', overflow: 'hidden', borderColor: alpha(c, 0.35) }}>
      <Box aria-hidden sx={{ position: 'absolute', insetInlineStart: 0, top: 0, bottom: 0, width: 3, bgcolor: c }} />
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
        <Box sx={{ width: 38, height: 38, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(c, 0.12), color: c }}><Icon fontSize="small" /></Box>
        <Typography variant="h5" sx={{ flex: 1 }}>{t(`admin.health.checks.${name}`, { defaultValue: humanize(name) })}</Typography>
        <StatusChip status={check?.status} map={HEALTH_STATUS} />
      </Stack>
      {children}
    </Card>
  )
}

export default function SystemHealthPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const { formatRelative, formatDateTime, formatNumber } = useFormat()
  const q = useQuery({ queryKey: ['admin', 'system-health'], queryFn: systemApi.health, refetchInterval: 30000, enabled: Boolean(user?.is_super_admin) })
  if (!user?.is_super_admin) return <Navigate to="/admin" replace />
  const d = q.data || {}
  const c = d.checks || {}
  const overall = theme.palette[tone(d.status)].main
  const known = ['database', 'queue', 'cache', 'storage', 'scheduler', 'mail', 'payments']
  const extra = Object.entries(c).filter(([k]) => !known.includes(k))

  return (
    <Box>
      <AdminPageHeader
        switcher={false}
        eyebrow={t('admin.common.platform')}
        title={t('nav.systemHealth')}
        subtitle={t('admin.health.subtitle')}
        actions={<Button variant="outlined" color="inherit" startIcon={<RefreshRoundedIcon />} onClick={() => q.refetch()} disabled={q.isFetching}>{t('common.refresh')}</Button>}
      />
      {q.isLoading && <CardsSkeleton count={6} height={160} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && (
        <Stack spacing={2.5}>
          <Card sx={{ p: { xs: 2, md: 3 }, background: `radial-gradient(120% 140% at 0% 0%, ${alpha(overall, 0.18)} 0%, transparent 55%), ${theme.fc.surface.paper}`, borderColor: alpha(overall, 0.35) }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }}>
              <Box sx={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(overall, 0.15), color: overall, boxShadow: `0 0 0 8px ${alpha(overall, 0.07)}`, animation: d.status === 'ok' ? 'none' : 'fcPulse 2s infinite', '@keyframes fcPulse': { '50%': { boxShadow: `0 0 0 14px ${alpha(overall, 0.02)}` } } }}>
                <MonitorHeartRoundedIcon fontSize="large" />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="display2" component="p" sx={{ color: overall }}>{t(`admin.health.overall.${d.status}`, { defaultValue: d.status })}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('admin.health.checkedAt', { when: formatRelative(d.checked_at) })} · {t('admin.health.autoRefresh')} · {d.environment}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                {Object.entries(d.versions || {}).map(([k, v]) => (
                  <Box key={k} sx={{ px: 1.5, py: 1, borderRadius: 2.5, border: `1px solid ${theme.fc.border}`, textAlign: 'center' }}>
                    <Typography variant="eyebrow" color="text.secondary"><CodeRoundedIcon sx={{ fontSize: 11, verticalAlign: 'middle' }} /> {k}</Typography>
                    <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{v}</Typography>
                  </Box>
                ))}
              </Stack>
            </Stack>
          </Card>
          {q.isFetching && <LinearProgress sx={{ height: 2 }} />}
          <Grid container spacing={2}>
            {c.database && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="database" check={c.database}>
                  <Metric label={t('admin.health.driver')} value={c.database.driver} />
                  <Metric label={t('admin.health.latency')} value={c.database.latency_ms != null ? `${formatNumber(c.database.latency_ms, { maximumFractionDigits: 1 })} ms` : null} />
                </CheckCard>
              </Grid>
            )}
            {c.cache && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="cache" check={c.cache}>
                  <Metric label={t('admin.health.driver')} value={c.cache.driver} />
                  <Metric label={t('admin.health.latency')} value={c.cache.latency_ms != null ? `${formatNumber(c.cache.latency_ms, { maximumFractionDigits: 1 })} ms` : null} />
                </CheckCard>
              </Grid>
            )}
            {c.scheduler && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="scheduler" check={c.scheduler}>
                  <Metric label={t('admin.health.lastRun')} value={c.scheduler.last_run_at ? formatRelative(c.scheduler.last_run_at) : t('admin.health.never')} />
                  <Typography variant="caption" color="text.secondary">{c.scheduler.status === 'ok' ? t('admin.health.schedulerOk') : t('admin.health.schedulerStale')}</Typography>
                </CheckCard>
              </Grid>
            )}
            {c.queue && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="queue" check={c.queue}>
                  <Metric label={t('admin.health.driver')} value={c.queue.driver} />
                  <Metric label={t('admin.health.pending')} value={c.queue.pending_jobs ?? '—'} />
                  <Metric label={t('admin.health.failed')} value={<Box component="span" sx={{ color: c.queue.failed_jobs ? 'error.main' : 'inherit' }}>{c.queue.failed_jobs ?? 0}</Box>} />
                </CheckCard>
              </Grid>
            )}
            {c.mail && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="mail" check={c.mail}>
                  <Metric label={t('admin.health.driver')} value={c.mail.driver} />
                  {['log', 'array'].includes(c.mail.driver) && <Typography variant="caption" color="warning.main">{t('admin.health.mailNotSending')}</Typography>}
                </CheckCard>
              </Grid>
            )}
            {c.payments && (
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name="payments" check={c.payments}>
                  <Metric label={t('admin.health.provider')} value={c.payments.provider} />
                  <Metric label={t('admin.health.configured')} value={c.payments.configured ? t('common.yes') : t('common.no')} />
                </CheckCard>
              </Grid>
            )}
            {extra.map(([k, v]) => (
              <Grid key={k} size={{ xs: 12, sm: 6, lg: 4 }}>
                <CheckCard name={k} check={v}>
                  {Object.entries(v || {}).filter(([kk, vv]) => kk !== 'status' && typeof vv !== 'object').map(([kk, vv]) => <Metric key={kk} label={humanize(kk)} value={String(vv)} />)}
                </CheckCard>
              </Grid>
            ))}
            {c.storage && (
              <Grid size={{ xs: 12 }}>
                <CheckCard name="storage" check={c.storage}>
                  <Grid container spacing={2}>
                    {(c.storage.disks || []).map((disk) => {
                      const used = disk.total_bytes ? 1 - disk.free_bytes / disk.total_bytes : null
                      const freePct = used !== null ? (1 - used) * 100 : null
                      const color = freePct === null ? theme.palette.info.main : freePct < 5 ? theme.palette.error.main : freePct < 15 ? theme.palette.warning.main : theme.palette.success.main
                      return (
                        <Grid key={disk.name} size={{ xs: 12, md: 6 }}>
                          <Box sx={{ p: 1.5, borderRadius: 2.5, border: `1px solid ${theme.fc.border}` }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                              <Typography sx={{ fontWeight: 650 }}>{disk.name} <Typography component="span" variant="caption" color="text.secondary">· {disk.driver}</Typography></Typography>
                              <Typography variant="caption" color={disk.writable ? 'success.main' : 'error.main'}>{disk.writable ? t('admin.health.writable') : t('admin.health.notWritable')}</Typography>
                            </Stack>
                            {used !== null && (
                              <>
                                <LinearProgress variant="determinate" value={used * 100} sx={{ mt: 1, height: 8, borderRadius: 4, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 } }} />
                                <Typography variant="caption" color="text.secondary" className="fc-num">
                                  {t('admin.health.freeOf', { free: formatBytes(disk.free_bytes), total: formatBytes(disk.total_bytes), pct: Math.round(freePct) })}
                                </Typography>
                              </>
                            )}
                          </Box>
                        </Grid>
                      )
                    })}
                  </Grid>
                </CheckCard>
              </Grid>
            )}
          </Grid>
          {c.queue?.recent_failures?.length > 0 && (
            <Card sx={{ overflowX: 'auto' }}>
              <Typography variant="h5" sx={{ p: 2.25, pb: 1 }}>{t('admin.health.failedJobs')}</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('admin.health.job')}</TableCell>
                    <TableCell>{t('admin.health.queue')}</TableCell>
                    <TableCell>{t('admin.health.error')}</TableCell>
                    <TableCell>{t('admin.health.failedAt')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {c.queue.recent_failures.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell sx={{ fontFamily: 'ui-monospace, monospace', fontSize: 12 }}>{f.job || '—'}</TableCell>
                      <TableCell>{f.queue}</TableCell>
                      <TableCell sx={{ maxWidth: 420 }}><Typography variant="caption" color="error.main" sx={{ wordBreak: 'break-word' }}>{f.error}</Typography></TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{f.failed_at ? formatDateTime(f.failed_at) : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </Stack>
      )}
    </Box>
  )
}
