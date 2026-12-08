import { useMemo, useState } from 'react'
import { Box, Button, Grid2 as Grid, LinearProgress, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded'
import HourglassBottomRoundedIcon from '@mui/icons-material/HourglassBottomRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded'
import PersonRemoveRoundedIcon from '@mui/icons-material/PersonRemoveRounded'
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { Link as RouterLink } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ErrorState, MetricTile, PageHeader, SectionCard, StatCard, StatusChip, flipInRtl } from '../../../components'
import { DonutChartCard } from '../../../components/charts'
import RevenueChart from './RevenueChart'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { paymentsApi, reportsApi, saveBlob } from '../api'
import { MEMBERSHIP_STATUS, ymd } from '../constants'
import { methodLabel, providerLabel } from '../components/bits'

const PRESETS = ['30d', '90d', '6m', '12m', 'ytd']
function presetRange(key) {
  const to = dayjs()
  const from = { '30d': to.subtract(29, 'day'), '90d': to.subtract(89, 'day'), '6m': to.subtract(6, 'month').add(1, 'day'), '12m': to.subtract(12, 'month').add(1, 'day'), ytd: to.startOf('year') }[key]
  return { from: ymd(from.toDate()), to: ymd(to.toDate()) }
}
const autoGroup = (from, to) => {
  const days = dayjs(to).diff(dayjs(from), 'day')
  return days > 120 ? 'month' : days > 45 ? 'week' : 'day'
}

/** Cohort retention heatmap (12 monthly cohorts). */
function RetentionHeatmap({ rows }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber, formatDate } = useFormat()
  const ok = theme.palette.success.main
  return (
    <Box sx={{ overflowX: 'auto', pb: 1 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${rows.length}, minmax(64px, 1fr))`, gap: 0.75, minWidth: rows.length * 68 }}>
        {rows.map((r) => {
          const d = `${r.cohort}-01T00:00:00Z`
          const rate = r.retention_rate
          const empty = rate === null || rate === undefined
          return (
            <Tooltip key={r.cohort} title={empty ? t('billing.reports.noCohort') : `${t('billing.reports.started')}: ${r.started} · ${t('billing.reports.retained')}: ${r.retained}`} arrow>
              <Box
                tabIndex={0}
                aria-label={`${r.cohort}: ${empty ? '—' : `${rate}%`}`}
                sx={{
                  borderRadius: 2.5,
                  p: 1,
                  textAlign: 'center',
                  border: `1px ${empty ? 'dashed' : 'solid'} ${empty ? theme.fc.border : alpha(ok, 0.25 + (rate / 100) * 0.4)}`,
                  bgcolor: empty ? 'transparent' : alpha(ok, 0.08 + (rate / 100) * 0.5),
                  outline: 'none',
                  '&:focus-visible': { boxShadow: theme.fc.focusRing },
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 600, lineHeight: 1.2 }}>
                  {formatDate(d, { month: 'short', year: '2-digit', timezone: 'UTC' })}
                </Typography>
                <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.25rem', display: 'block', mt: 0.5, color: empty ? 'text.disabled' : 'text.primary' }}>
                  {empty ? '—' : `${formatNumber(rate)}%`}
                </Typography>
                <Typography variant="caption" color="text.secondary" className="fc-num">{r.started > 0 ? `${r.retained}/${r.started}` : ' '}</Typography>
              </Box>
            </Tooltip>
          )
        })}
      </Box>
    </Box>
  )
}

/** Admin › Revenue & reports. */
export default function RevenueReportsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const { formatCurrency, formatNumber, formatPercent, formatDate } = useFormat()
  const canExport = useCan('reports.export')
  const [preset, setPreset] = useState('6m')
  const [range, setRange] = useState(() => presetRange('6m'))
  const [group, setGroup] = useState(null) // null = auto
  const effectiveGroup = group || autoGroup(range.from, range.to)

  const revenue = useQuery({ queryKey: ['admin', 'billing', 'reports', 'revenue', range, effectiveGroup], queryFn: () => reportsApi.revenue({ ...range, group: effectiveGroup }), placeholderData: keepPreviousData })
  const ms = useQuery({ queryKey: ['admin', 'billing', 'reports', 'memberships', range], queryFn: () => reportsApi.memberships(range), placeholderData: keepPreviousData })

  const cur = revenue.data?.totals?.currency
  const money = (v) => formatCurrency(v, cur, Number(v) >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 0 })
  const fullMoney = (v) => formatCurrency(v, cur)

  const xLabel = useMemo(() => {
    return (p) => {
      if (/^\d{4}-\d{2}$/.test(p)) return formatDate(`${p}-01T00:00:00Z`, { month: 'short', year: '2-digit', timezone: 'UTC' })
      if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return formatDate(`${p}T00:00:00Z`, { month: 'short', day: 'numeric', timezone: 'UTC' })
      const w = /^(\d{4})-W(\d{1,2})$/.exec(p)
      if (w) return t('billing.reports.week', { n: Number(w[2]) })
      return p
    }
  }, [formatDate, t])

  const series = revenue.data?.series || []
  const totals = revenue.data?.totals
  const outstanding = revenue.data?.outstanding
  const byPlan = (revenue.data?.by_plan || []).map((r) => ({ label: r.plan_name || t('billing.reports.other'), value: r.gross }))
  const byProvider = (revenue.data?.by_provider || []).map((r) => ({ label: r.method ? `${methodLabel(t, r.method)}${r.provider && r.provider !== 'manual' ? ` · ${providerLabel(t, r.provider)}` : ''}` : providerLabel(t, r.provider), value: r.gross }))
  const m = ms.data
  const statusTotal = m ? Object.values(m.by_status || {}).reduce((a, b) => a + b, 0) : 0

  const pickPreset = (_, v) => {
    if (!v) return
    setPreset(v)
    setRange(presetRange(v))
  }
  const setDate = (key) => (d) => {
    if (!d || !d.isValid()) return
    setPreset(null)
    setRange((r) => ({ ...r, [key]: d.format('YYYY-MM-DD') }))
  }
  const exportCsv = async () => {
    try {
      const res = await paymentsApi.exportCsv({ filter: { paid_at: range } })
      saveBlob(res, 'payments.csv')
      toast.success(t('billing.payments.exported'))
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <>
      <PageHeader
        title={t('billing.reports.title')}
        subtitle={t('billing.reports.subtitle')}
        actions={canExport && <Button variant="outlined" color="inherit" startIcon={<FileDownloadRoundedIcon />} onClick={exportCsv}>{t('billing.reports.export')}</Button>}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} useFlexGap flexWrap="wrap">
          <ToggleButtonGroup size="small" exclusive value={preset} onChange={pickPreset} aria-label={t('billing.reports.range')} sx={{ flexWrap: 'wrap' }}>
            {PRESETS.map((p) => <ToggleButton key={p} value={p}>{t(`billing.reports.presets.${p}`)}</ToggleButton>)}
          </ToggleButtonGroup>
          <Stack direction="row" spacing={1} alignItems="center">
            <DatePicker label={t('common.from')} value={dayjs(range.from)} onChange={setDate('from')} maxDate={dayjs(range.to)} slotProps={{ textField: { size: 'small', sx: { width: 160 } } }} />
            <DatePicker label={t('common.to')} value={dayjs(range.to)} onChange={setDate('to')} minDate={dayjs(range.from)} disableFuture slotProps={{ textField: { size: 'small', sx: { width: 160 } } }} />
          </Stack>
          <Box sx={{ flex: 1 }} />
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{t('billing.reports.groupBy')}</Typography>
            <ToggleButtonGroup size="small" exclusive value={effectiveGroup} onChange={(_, v) => v && setGroup(v)} aria-label={t('billing.reports.groupBy')}>
              {['day', 'week', 'month'].map((g) => <ToggleButton key={g} value={g}>{t(`billing.reports.group.${g}`)}</ToggleButton>)}
            </ToggleButtonGroup>
          </Stack>
        </Stack>
      </PageHeader>

      {revenue.isFetching && !revenue.isLoading && <LinearProgress sx={{ mb: 1, height: 2, borderRadius: 1 }} />}

      {revenue.isError ? (
        <SectionCard><ErrorState error={revenue.error} onRetry={revenue.refetch} /></SectionCard>
      ) : (
        <Stack spacing={2.5}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <StatCard variant="hero" loading={revenue.isLoading} label={t('billing.reports.net')} value={totals ? money(totals.net) : null} icon={<TrendingUpRoundedIcon />} sparkline={series.map((s) => s.net)} footer={totals && <Typography variant="caption" color="text.secondary">{t('billing.reports.paymentsCount', { count: totals.payments_count })}</Typography>} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3, lg: 2.66 }}>
              <StatCard loading={revenue.isLoading} label={t('billing.reports.gross')} value={totals ? money(totals.gross) : null} icon={<AccountBalanceWalletRoundedIcon />} color="secondary" sparkline={series.map((s) => s.gross)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3, lg: 2.66 }}>
              <StatCard loading={revenue.isLoading} label={t('billing.reports.refunds')} value={totals ? money(totals.refunds) : null} icon={<UndoRoundedIcon />} color="warning" sparkline={series.map((s) => s.refunds)} />
            </Grid>
            <Grid size={{ xs: 12, md: 12, lg: 2.66 }}>
              <StatCard
                loading={revenue.isLoading}
                label={t('billing.reports.outstanding')}
                value={outstanding ? money(outstanding.balance) : null}
                icon={<HourglassBottomRoundedIcon />}
                color={outstanding?.overdue > 0 ? 'error' : 'info'}
                footer={
                  outstanding && (
                    <Stack spacing={0.5}>
                      <Typography variant="caption" color="text.secondary">{t('billing.reports.openInvoices', { count: outstanding.invoices_count })}</Typography>
                      {outstanding.overdue > 0 && <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 700 }}>{t('billing.reports.overdue', { amount: fullMoney(outstanding.overdue) })}</Typography>}
                      <Button size="small" component={RouterLink} to="/admin/invoices?f_status=open" endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ alignSelf: 'flex-start', px: 0 }}>
                        {t('billing.reports.viewInvoices')}
                      </Button>
                    </Stack>
                  )
                }
              />
            </Grid>
          </Grid>

          <SectionCard title={t('billing.reports.revenueOverTime')} subtitle={totals ? `${t('billing.reports.gross')} ${fullMoney(totals.gross)} · ${t('billing.reports.refunds')} ${fullMoney(totals.refunds)}` : undefined}>
            <RevenueChart data={series} loading={revenue.isLoading} xLabel={xLabel} money={fullMoney} compact={(v) => formatNumber(v, { compact: true })} />
          </SectionCard>

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <DonutChartCard title={t('billing.reports.byPlan')} loading={revenue.isLoading} data={byPlan} valueFormatter={fullMoney} centerValue={totals ? money(totals.gross) : undefined} centerLabel={t('billing.reports.gross')} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <DonutChartCard title={t('billing.reports.byProvider')} loading={revenue.isLoading} data={byProvider} valueFormatter={fullMoney} centerValue={totals ? money(totals.gross) : undefined} centerLabel={t('billing.reports.gross')} />
            </Grid>
          </Grid>
        </Stack>
      )}

      <Typography variant="h4" component="h2" sx={{ mt: 4, mb: 2 }}>{t('billing.reports.membershipHealth')}</Typography>
      {ms.isError ? (
        <SectionCard><ErrorState error={ms.error} onRetry={ms.refetch} /></SectionCard>
      ) : (
        <Stack spacing={2.5}>
          <Grid container spacing={2}>
            {[
              { k: 'active', label: t('billing.reports.active'), value: m ? formatNumber(m.active) : null, icon: <GroupsRoundedIcon />, color: theme.fc.brand.primary },
              { k: 'new', label: t('billing.reports.newMembers'), value: m ? formatNumber(m.new) : null, icon: <PersonAddAlt1RoundedIcon />, color: theme.palette.success.main },
              { k: 'cancelled', label: t('billing.reports.cancelled'), value: m ? formatNumber(m.cancelled) : null, icon: <PersonRemoveRoundedIcon />, color: theme.palette.error.main },
              { k: 'churn', label: t('billing.reports.churn'), value: m ? formatPercent((m.churn_rate || 0) / 100, { maximumFractionDigits: 1 }) : null, icon: <UndoRoundedIcon />, color: theme.palette.warning.main, hint: t('billing.reports.churnHint') },
              { k: 'mrr', label: t('billing.reports.mrr'), value: m ? money(m.mrr) : null, icon: <AutorenewRoundedIcon />, color: theme.fc.brand.secondary, hint: t('billing.reports.mrrHint') },
            ].map((x) => (
              <Grid key={x.k} size={{ xs: 6, md: 4, lg: 2.4 }}>
                <MetricTile label={x.label} value={ms.isLoading ? '…' : x.value} icon={x.icon} color={x.color} hint={x.hint} sx={{ height: '100%' }} />
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <SectionCard title={t('billing.reports.retention')} subtitle={t('billing.reports.retentionHint')}>
                {ms.isLoading ? <LinearProgress /> : <RetentionHeatmap rows={m?.retention || []} />}
              </SectionCard>
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <SectionCard title={t('billing.reports.byStatus')} sx={{ height: '100%' }}>
                <Stack spacing={1.5}>
                  {Object.entries(m?.by_status || {}).map(([status, count]) => (
                    <Box key={status}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                        <StatusChip status={status} map={MEMBERSHIP_STATUS} />
                        <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{formatNumber(count)}</Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={statusTotal ? (count / statusTotal) * 100 : 0}
                        color={MEMBERSHIP_STATUS[status]?.color && MEMBERSHIP_STATUS[status].color !== 'default' ? MEMBERSHIP_STATUS[status].color : 'inherit'}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  ))}
                  {!ms.isLoading && statusTotal === 0 && <Typography variant="body2" color="text.secondary">{t('billing.common.noData')}</Typography>}
                </Stack>
              </SectionCard>
            </Grid>
          </Grid>
        </Stack>
      )}
    </>
  )
}
