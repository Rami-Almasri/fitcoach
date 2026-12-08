import { Box, Chip, Stack, Typography, useTheme } from '@mui/material'
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { Skeleton } from '@mui/material'
import useFormat from '../../../hooks/useFormat'
import { plainDate, useMacroColors } from '../lib'

/** Daily calories vs target bars with adherence summary. `summary` = GET …/nutrition/summary payload. */
export default function AdherenceChart({ summary, loading, error, onRetry, title }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const { formatNumber } = useFormat()
  const c = useMacroColors()
  const rtl = theme.direction === 'rtl'
  const series = summary?.series || []
  const hasData = series.some((r) => r.calories > 0)
  const adh = summary?.adherence
  return (
    <SectionCard
      title={title || t('nutrition.adherence.title')}
      subtitle={t('nutrition.adherence.subtitle')}
      action={adh && adh.days_counted > 0 && <Chip color={adh.percent >= 70 ? 'success' : adh.percent >= 40 ? 'warning' : 'default'} label={t('nutrition.adherence.percent', { value: Math.round(adh.percent) })} />}
    >
      {loading ? (
        <Skeleton variant="rounded" height={220} />
      ) : error ? (
        <ErrorState compact error={error} onRetry={onRetry} />
      ) : !hasData ? (
        <EmptyState compact title={t('nutrition.adherence.empty')} description={t('nutrition.adherence.emptyText')} />
      ) : (
        <>
          <Box sx={{ height: 220, direction: 'ltr' }} role="img" aria-label={t('nutrition.adherence.title')}>
            <ResponsiveContainer>
              <ComposedChart data={series} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={theme.fc.border} />
                <XAxis dataKey="date" reversed={rtl} tickFormatter={(d) => plainDate(d, i18n.language, { weekday: 'short' })} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                <YAxis orientation={rtl ? 'right' : 'left'} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: theme.palette.action.hover }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const r = payload[0].payload
                    return (
                      <Box sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: theme.fc.surface.raised, border: `1px solid ${theme.fc.borderStrong}` }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{plainDate(r.date, i18n.language, { weekday: 'long', day: 'numeric', month: 'short' })}</Typography>
                        <Typography variant="body2" className="fc-num">{formatNumber(r.calories)} {t('nutrition.kcal')}</Typography>
                        {r.target_calories ? <Typography variant="caption" color="text.secondary">{t('nutrition.adherence.target', { value: formatNumber(r.target_calories) })}</Typography> : null}
                      </Box>
                    )
                  }}
                />
                <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {series.map((r) => <Cell key={r.date} fill={r.adherent ? c.calories : theme.palette.action.disabled} fillOpacity={r.adherent ? 1 : 0.7} />)}
                </Bar>
                <Line type="monotone" dataKey="target_calories" stroke={theme.palette.warning.main} strokeDasharray="4 4" dot={false} strokeWidth={2} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </Box>
          <Stack direction="row" spacing={2.5} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            <Typography variant="caption" color="text.secondary">{t('nutrition.adherence.days', { adherent: adh?.days_adherent ?? 0, counted: adh?.days_counted ?? 0 })}</Typography>
            {summary?.averages?.calories ? <Typography variant="caption" color="text.secondary" className="fc-num">{t('nutrition.adherence.avg', { value: formatNumber(Math.round(summary.averages.calories)) })}</Typography> : null}
          </Stack>
        </>
      )}
    </SectionCard>
  )
}
