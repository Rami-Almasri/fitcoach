import { useId } from 'react'
import { Box, Skeleton, Stack, Typography, useTheme } from '@mui/material'
import ShowChartRoundedIcon from '@mui/icons-material/ShowChartRounded'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useTranslation } from 'react-i18next'
import SectionCard from '../display/SectionCard'
import EmptyState from '../feedback/EmptyState'
import ErrorState from '../feedback/ErrorState'
import { formatNumber } from '../../utils/format'

/**
 * Shared props for all chart cards:
 * @typedef {object} ChartCardProps
 * @property {React.ReactNode} [title]
 * @property {React.ReactNode} [subtitle]
 * @property {React.ReactNode} [action]
 * @property {object[]} data                  Rows, e.g. [{ date: '2026-01-01', volume: 1200, sessions: 3 }]
 * @property {string} [xKey]                  Category key (default 'label').
 * @property {{ key: string, label?: string, color?: string }[]} [series]  Defaults to a single series 'value'.
 * @property {number} [height=260]
 * @property {boolean} [loading]
 * @property {object} [error]                 ApiError → ErrorState
 * @property {() => void} [onRetry]
 * @property {(v: number) => string} [valueFormatter]
 * @property {(x: any) => string} [xFormatter]
 * @property {boolean} [legend]
 * @property {boolean} [bare]                 Render without the card wrapper.
 */

function useChartTheme() {
  const theme = useTheme()
  const { i18n } = useTranslation()
  return {
    theme,
    rtl: theme.direction === 'rtl',
    lang: i18n.language,
    palette: theme.fc.chart,
    grid: theme.fc.border,
    axis: { fill: theme.palette.text.secondary, fontSize: 11, fontFamily: theme.typography.fontFamily },
  }
}

function ChartTooltip({ active, payload, label, valueFormatter, xFormatter }) {
  const theme = useTheme()
  if (!active || !payload?.length) return null
  return (
    <Box sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: theme.fc.surface.raised, border: `1px solid ${theme.fc.borderStrong}`, boxShadow: '0 12px 32px -12px rgba(0,0,0,.5)', minWidth: 120 }}>
      {label !== undefined && (
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {xFormatter ? xFormatter(label) : label}
        </Typography>
      )}
      {payload.map((p) => (
        <Stack key={p.dataKey ?? p.name} direction="row" alignItems="center" spacing={1} sx={{ mt: 0.5 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: p.color || p.payload?.fill }} />
          <Typography variant="caption" sx={{ flex: 1 }}>
            {p.name}
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }} className="fc-num">
            {valueFormatter ? valueFormatter(p.value) : formatNumber(p.value)}
          </Typography>
        </Stack>
      ))}
    </Box>
  )
}

function Frame({ title, subtitle, action, height, loading, error, onRetry, empty, bare, children, sx }) {
  const { t } = useTranslation()
  let content
  if (loading) content = <Skeleton variant="rounded" height={height} />
  else if (error) content = <ErrorState error={error} onRetry={onRetry} compact sx={{ minHeight: height, justifyContent: 'center' }} />
  else if (empty) content = <EmptyState compact icon={<ShowChartRoundedIcon />} title={t('charts.noData')} description={t('charts.noDataHint')} sx={{ minHeight: height, py: 2 }} />
  // `dir` attribute (not CSS `direction`, which the RTL stylis plugin would flip) keeps recharts' internal layout LTR.
  else content = <Box dir="ltr" sx={{ width: '100%', height }}>{children}</Box>
  if (bare) return content
  return (
    <SectionCard title={title} subtitle={subtitle} action={action} sx={sx}>
      {content}
    </SectionCard>
  )
}

const isEmpty = (data, series) => !Array.isArray(data) || data.length === 0 || data.every((r) => series.every((s) => r[s.key] === null || r[s.key] === undefined || Number(r[s.key]) === 0))

function useAxes({ xKey, valueFormatter, xFormatter }) {
  const c = useChartTheme()
  const fmt = valueFormatter || ((v) => formatNumber(v, { locale: c.lang, compact: true }))
  return {
    c,
    x: <XAxis dataKey={xKey} reversed={c.rtl} tick={c.axis} tickLine={false} axisLine={false} tickFormatter={xFormatter} minTickGap={16} dy={6} />,
    y: <YAxis orientation={c.rtl ? 'right' : 'left'} tick={c.axis} tickLine={false} axisLine={false} tickFormatter={fmt} width={44} />,
    grid: <CartesianGrid stroke={c.grid} strokeDasharray="3 4" vertical={false} />,
    tooltip: (cursor) => <Tooltip cursor={cursor} content={<ChartTooltip valueFormatter={valueFormatter} xFormatter={xFormatter} />} />,
  }
}

const defaultSeries = [{ key: 'value' }]
const legendEl = (c) => <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: c.theme.palette.text.secondary, paddingTop: 8 }} />

/** Line chart card. @param {ChartCardProps & { curved?: boolean, dots?: boolean }} props */
export function LineChartCard({ data = [], xKey = 'label', series = defaultSeries, height = 260, curved = true, dots = false, legend, valueFormatter, xFormatter, ...frame }) {
  const { c, x, y, grid, tooltip } = useAxes({ xKey, valueFormatter, xFormatter })
  return (
    <Frame height={height} empty={isEmpty(data, series)} {...frame}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {grid}
          {x}
          {y}
          {tooltip({ stroke: c.theme.fc.borderStrong })}
          {legend && legendEl(c)}
          {series.map((s, i) => (
            <Line key={s.key} type={curved ? 'monotone' : 'linear'} dataKey={s.key} name={s.label || s.key} stroke={s.color || c.palette[i % c.palette.length]} strokeWidth={2.5} dot={dots ? { r: 3, strokeWidth: 0 } : false} activeDot={{ r: 5, strokeWidth: 2, stroke: c.theme.fc.surface.paper }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Frame>
  )
}

/** Area chart card with gradient fills. @param {ChartCardProps & { stacked?: boolean }} props */
export function AreaChartCard({ data = [], xKey = 'label', series = defaultSeries, height = 260, stacked = false, legend, valueFormatter, xFormatter, ...frame }) {
  const { c, x, y, grid, tooltip } = useAxes({ xKey, valueFormatter, xFormatter })
  const id = useId().replace(/:/g, '')
  return (
    <Frame height={height} empty={isEmpty(data, series)} {...frame}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s, i) => {
              const col = s.color || c.palette[i % c.palette.length]
              return (
                <linearGradient key={s.key} id={`ag-${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={col} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={col} stopOpacity={0} />
                </linearGradient>
              )
            })}
          </defs>
          {grid}
          {x}
          {y}
          {tooltip({ stroke: c.theme.fc.borderStrong })}
          {legend && legendEl(c)}
          {series.map((s, i) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label || s.key} stackId={stacked ? 'a' : undefined} stroke={s.color || c.palette[i % c.palette.length]} strokeWidth={2.5} fill={`url(#ag-${id}-${i})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </Frame>
  )
}

/** Bar chart card. @param {ChartCardProps & { stacked?: boolean, horizontal?: boolean }} props */
export function BarChartCard({ data = [], xKey = 'label', series = defaultSeries, height = 260, stacked = false, legend, valueFormatter, xFormatter, ...frame }) {
  const { c, x, y, grid, tooltip } = useAxes({ xKey, valueFormatter, xFormatter })
  return (
    <Frame height={height} empty={isEmpty(data, series)} {...frame}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
          {grid}
          {x}
          {y}
          {tooltip({ fill: c.theme.palette.action.hover })}
          {legend && legendEl(c)}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label || s.key} stackId={stacked ? 'a' : undefined} fill={s.color || c.palette[i % c.palette.length]} radius={stacked && i < series.length - 1 ? 0 : [6, 6, 0, 0]} maxBarSize={36} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </Frame>
  )
}

/**
 * Donut chart card with center total and legend list.
 * @param {ChartCardProps & { nameKey?: string, valueKey?: string, centerLabel?: React.ReactNode, centerValue?: React.ReactNode }} props
 *   data rows: `{ [nameKey]: 'Strength', [valueKey]: 12, color?: '#hex' }`
 */
export function DonutChartCard({ data = [], nameKey = 'label', valueKey = 'value', height = 240, centerLabel, centerValue, valueFormatter, ...frame }) {
  const c = useChartTheme()
  const total = data.reduce((sum, r) => sum + (Number(r[valueKey]) || 0), 0)
  const fmt = valueFormatter || ((v) => formatNumber(v, { locale: c.lang }))
  return (
    <Frame height={height} empty={!data.length || total === 0} {...frame}>
      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" spacing={2} sx={{ height: '100%' }}>
        <Box sx={{ position: 'relative', width: { xs: '100%', sm: '55%' }, height: '100%', minHeight: 180 }}>
          <ResponsiveContainer>
            <PieChart>
              <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} />} />
              <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="68%" outerRadius="92%" paddingAngle={2} stroke="none" cornerRadius={4}>
                {data.map((r, i) => (
                  <Cell key={i} fill={r.color || c.palette[i % c.palette.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.75rem' }}>
              {centerValue ?? fmt(total)}
            </Typography>
            {centerLabel && (
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {centerLabel}
              </Typography>
            )}
          </Box>
        </Box>
        <Stack spacing={1} dir={c.rtl ? 'rtl' : 'ltr'} sx={{ flex: 1, width: '100%' }}>
          {data.map((r, i) => (
            <Stack key={i} direction="row" alignItems="center" spacing={1}>
              <Box sx={{ width: 10, height: 10, borderRadius: 1, bgcolor: r.color || c.palette[i % c.palette.length], flexShrink: 0 }} />
              <Typography variant="body2" sx={{ flex: 1 }} noWrap>
                {r[nameKey]}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">
                {fmt(r[valueKey])}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Frame>
  )
}
