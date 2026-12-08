import { useId } from 'react'
import { Box, Skeleton, Stack, Typography, useTheme } from '@mui/material'
import ShowChartRoundedIcon from '@mui/icons-material/ShowChartRounded'
import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../components'

function RevenueTooltip({ active, payload, label, xLabel, money }) {
  const theme = useTheme()
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <Box sx={{ px: 1.75, py: 1.25, borderRadius: 2.5, bgcolor: theme.fc.surface.raised, border: `1px solid ${theme.fc.borderStrong}`, boxShadow: '0 16px 40px -16px rgba(0,0,0,.45)', minWidth: 180 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{xLabel(label)}</Typography>
      {payload.map((p) => (
        <Stack key={p.dataKey} direction="row" alignItems="center" spacing={1} sx={{ mt: 0.5 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: p.color }} />
          <Typography variant="caption" sx={{ flex: 1 }}>{p.name}</Typography>
          <Typography variant="caption" className="fc-num" sx={{ fontWeight: 700 }}>{money(Math.abs(p.value))}</Typography>
        </Stack>
      ))}
      {row.payments_count > 0 && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
          {row.payments_count} ×
        </Typography>
      )}
    </Box>
  )
}

/**
 * Revenue over time: net as a gradient area, gross as a line, refunds as negative bars.
 * Axis uses compact numbers; the tooltip shows full currency amounts.
 * @param {{ data: {period, gross, refunds, net, payments_count}[], loading?: boolean, height?: number, xLabel: (p) => string, money: (v) => string, compact: (v) => string }} props
 */
export default function RevenueChart({ data = [], loading, height = 320, xLabel, money, compact }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const id = useId().replace(/:/g, '')
  const rtl = theme.direction === 'rtl'
  const netColor = theme.fc.brand.primary
  const grossColor = theme.fc.brand.secondary
  const refundColor = theme.palette.warning.main
  const axis = { fill: theme.palette.text.secondary, fontSize: 11, fontFamily: theme.typography.fontFamily }
  const rows = data.map((r) => ({ ...r, refundsNeg: -Math.abs(Number(r.refunds) || 0) }))
  const empty = !rows.length || rows.every((r) => !Number(r.gross) && !Number(r.refunds))
  const hasRefunds = rows.some((r) => r.refundsNeg < 0)

  if (loading) return <Skeleton variant="rounded" height={height} />
  if (empty) return <EmptyState compact icon={<ShowChartRoundedIcon />} title={t('charts.noData')} description={t('charts.noDataHint')} sx={{ minHeight: height }} />

  return (
    <Box dir="ltr" sx={{ width: '100%', height }}>
      <ResponsiveContainer>
        <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id={`net-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={netColor} stopOpacity={0.45} />
              <stop offset="100%" stopColor={netColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={theme.fc.border} strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="period" reversed={rtl} tick={axis} tickLine={false} axisLine={false} tickFormatter={xLabel} minTickGap={20} dy={6} />
          <YAxis orientation={rtl ? 'right' : 'left'} tick={axis} tickLine={false} axisLine={false} tickFormatter={compact} width={56} />
          {hasRefunds && <ReferenceLine y={0} stroke={theme.fc.borderStrong} />}
          <Tooltip cursor={{ stroke: theme.fc.borderStrong }} content={<RevenueTooltip xLabel={xLabel} money={money} />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={(v) => <span style={{ color: theme.palette.text.secondary }}>{v}</span>} />
          <Area type="monotone" dataKey="net" name={t('billing.reports.net')} stroke={netColor} strokeWidth={2.5} fill={`url(#net-${id})`} activeDot={{ r: 5, strokeWidth: 2, stroke: theme.fc.surface.paper }} />
          <Line type="monotone" dataKey="gross" name={t('billing.reports.gross')} stroke={grossColor} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} />
          {hasRefunds && <Bar dataKey="refundsNeg" name={t('billing.reports.refunds')} fill={refundColor} radius={[0, 0, 4, 4]} maxBarSize={18} />}
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  )
}
