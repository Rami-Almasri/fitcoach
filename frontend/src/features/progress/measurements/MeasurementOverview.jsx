import { useMemo, useState } from 'react'
import { Box, Chip, Grid2 as Grid, Stack, ToggleButton, ToggleButtonGroup, Typography, alpha, useTheme } from '@mui/material'
import StraightenRoundedIcon from '@mui/icons-material/StraightenRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { LineChartCard } from '../../../components/charts'
import useFormat from '../../../hooks/useFormat'
import Sparkline from '../../../components/charts/Sparkline'
import { measurementsApi } from '../api'
import { lowerIsBetter, neutralDelta } from './useMeasurementTypes'
import '../i18n'

const RANGES = [{ key: '30', days: 30 }, { key: '90', days: 90 }, { key: '180', days: 180 }, { key: 'all', days: null }]
const isoDaysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10)

/** Direction colour for a delta: favourable → success, unfavourable → error, neutral → text. */
function deltaTone(type, delta, theme) {
  if (!delta) return theme.palette.text.secondary
  if (neutralDelta(type)) return theme.palette.info.main
  const good = lowerIsBetter(type) ? delta < 0 : delta > 0
  return good ? theme.palette.success.main : theme.palette.error.main
}

export function SummaryCard({ item, selected, onSelect, series }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatDate, formatNumber } = useFormat()
  const d = item.delta_first
  const tone = deltaTone(item.type, d, theme)
  return (
    <Box
      component="button" type="button" onClick={onSelect} aria-pressed={selected}
      sx={{
        textAlign: 'start', width: '100%', cursor: 'pointer', p: 2, borderRadius: 4, font: 'inherit', color: 'text.primary',
        bgcolor: selected ? alpha(theme.fc.brand.primary, 0.08) : 'background.paper',
        border: `1px solid ${selected ? alpha(theme.fc.brand.primary, 0.6) : theme.fc.border}`,
        transition: 'all .15s', '&:hover': { borderColor: theme.fc.borderStrong }, '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' },
      }}
    >
      <Typography variant="eyebrow" color="text.secondary">{item.type?.name}</Typography>
      <Stack direction="row" alignItems="baseline" spacing={0.75} sx={{ mt: 0.75 }}>
        <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.9rem' }}>{item.latest ? formatNumber(item.latest.display_value, { maximumFractionDigits: 1 }) : '—'}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{item.display_unit}</Typography>
      </Stack>
      {item.latest && <Typography variant="caption" color="text.secondary">{formatDate(item.latest.date, { month: 'short', day: 'numeric' })}</Typography>}
      <Stack direction="row" spacing={1.5} sx={{ mt: 1 }} alignItems="center" flexWrap="wrap" useFlexGap>
        {item.delta_previous_display != null && item.delta_previous !== 0 && (
          <Typography variant="caption" sx={{ fontWeight: 700, color: deltaTone(item.type, item.delta_previous, theme) }} className="fc-num">
            {item.delta_previous > 0 ? '▲' : '▼'} {formatNumber(Math.abs(item.delta_previous_display), { maximumFractionDigits: 1 })} {t('progress.measurements.vsPrevious')}
          </Typography>
        )}
        {item.delta_first_display != null && d !== 0 && item.count > 1 && (
          <Typography variant="caption" sx={{ fontWeight: 700, color: tone }} className="fc-num">
            {d > 0 ? '▲' : '▼'} {formatNumber(Math.abs(item.delta_first_display), { maximumFractionDigits: 1 })} {t('progress.measurements.sinceStart')}
          </Typography>
        )}
      </Stack>
      {series?.length > 1 && <Box sx={{ mt: 1, mx: -0.5 }}><Sparkline data={series} color={tone} height={32} /></Box>}
    </Box>
  )
}

/** Summary cards per type + multi-series line chart with type selector and date range. */
export default function MeasurementOverview({ base, onLog }) {
  const { t } = useTranslation()
  const { formatDate } = useFormat()
  const api = useMemo(() => measurementsApi(base), [base])
  const [selected, setSelected] = useState([])
  const [range, setRange] = useState('90')

  const summary = useQuery({ queryKey: ['progress', 'measurements', base, 'summary'], queryFn: api.summary })
  const items = summary.data || []
  const withData = items.filter((i) => i.count > 0)
  const activeIds = selected.length ? selected : withData.slice(0, 1).map((i) => i.type.id)
  const days = RANGES.find((r) => r.key === range)?.days
  const series = useQuery({
    queryKey: ['progress', 'measurements', base, 'series', activeIds, range],
    queryFn: () => api.series({ type_ids: activeIds, from: days ? isoDaysAgo(days) : undefined }),
    enabled: activeIds.length > 0,
  })

  const chart = useMemo(() => {
    const byDate = new Map()
    ;(series.data || []).forEach((s) => s.points.forEach((p) => {
      const row = byDate.get(p.date) || { date: p.date }
      row[`t${s.type.id}`] = p.value
      byDate.set(p.date, row)
    }))
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  }, [series.data])
  const chartSeries = (series.data || []).map((s) => ({ key: `t${s.type.id}`, label: `${s.type.name} (${s.unit})` }))

  if (summary.isLoading) return <CardsSkeleton count={4} />
  if (summary.isError) return <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
  if (!withData.length) {
    return (
      <SectionCard variant="sunken">
        <EmptyState icon={<StraightenRoundedIcon />} title={t('progress.measurements.emptyTitle')} description={t('progress.measurements.emptyText')} action={onLog ? { label: t('progress.measurements.log'), onClick: onLog } : undefined} />
      </SectionCard>
    )
  }

  const toggle = (id) => setSelected((cur) => {
    const base0 = cur.length ? cur : activeIds
    return base0.includes(id) ? (base0.length > 1 ? base0.filter((x) => x !== id) : base0) : [...base0, id].slice(0, 6)
  })

  return (
    <Stack spacing={2.5}>
      <Grid container spacing={1.5}>
        {withData.map((i) => (
          <Grid key={i.type.id} size={{ xs: 6, sm: 4, lg: 3 }}>
            <SummaryCard item={i} selected={activeIds.includes(i.type.id)} onSelect={() => toggle(i.type.id)} />
          </Grid>
        ))}
      </Grid>
      <LineChartCard
        title={t('progress.measurements.trend')}
        subtitle={t('progress.measurements.trendHint')}
        action={
          <ToggleButtonGroup size="small" exclusive value={range} onChange={(_, v) => v && setRange(v)} aria-label={t('progress.measurements.range')}>
            {RANGES.map((r) => <ToggleButton key={r.key} value={r.key} sx={{ px: 1.25 }}>{t(`progress.measurements.range_${r.key}`)}</ToggleButton>)}
          </ToggleButtonGroup>
        }
        data={chart} xKey="date" xFormatter={(d) => formatDate(d, { month: 'short', day: 'numeric' })}
        series={chartSeries} legend={chartSeries.length > 1} dots height={300}
        loading={series.isLoading} error={series.error} onRetry={() => series.refetch()}
        valueFormatter={(v) => String(Math.round(v * 10) / 10)}
      />
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" aria-hidden={false}>
        {withData.map((i) => (
          <Chip key={i.type.id} size="small" label={i.type.name} onClick={() => toggle(i.type.id)} color={activeIds.includes(i.type.id) ? 'primary' : 'default'} variant={activeIds.includes(i.type.id) ? 'filled' : 'outlined'} />
        ))}
      </Stack>
    </Stack>
  )
}
