import { Box, Card, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import Sparkline from '../charts/Sparkline'
import DeltaChip from './DeltaChip'

/**
 * KPI card: label, big display-font value, delta chip, icon and optional sparkline.
 *
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {React.ReactNode} props.value       Pre-formatted value (use useFormat()).
 * @param {React.ReactNode} [props.unit]      Small unit after the value ("kg", "kcal").
 * @param {number} [props.delta]              Percent change; renders a DeltaChip.
 * @param {string} [props.deltaLabel]         e.g. "vs last week".
 * @param {boolean} [props.invertDelta]       Decrease is good.
 * @param {React.ReactNode} [props.icon]
 * @param {number[]} [props.sparkline]        Trend series.
 * @param {'primary'|'secondary'|'success'|'warning'|'error'|'info'} [props.color]  Accent color.
 * @param {'default'|'hero'} [props.variant]  hero = large gradient card for the headline metric.
 * @param {boolean} [props.loading]
 * @param {React.ReactNode} [props.footer]
 * @param {() => void} [props.onClick]
 */
export default function StatCard({ label, value, unit, delta, deltaLabel, invertDelta, icon, sparkline, color = 'primary', variant = 'default', loading = false, footer, onClick, sx }) {
  const theme = useTheme()
  const accent = color === 'primary' ? theme.fc.brand.primary : color === 'secondary' ? theme.fc.brand.secondary : theme.palette[color]?.main || theme.fc.brand.primary
  const hero = variant === 'hero'

  return (
    <Card
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      role={onClick ? 'button' : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick(e) : undefined}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 2, md: hero ? 3 : 2.5 },
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: onClick ? 'pointer' : 'default',
        ...(hero && {
          background: `radial-gradient(120% 120% at 100% 0%, ${alpha(accent, 0.22)} 0%, transparent 55%), ${theme.fc.surface.paper}`,
          borderColor: alpha(accent, 0.3),
        }),
        '&:hover': onClick ? { transform: 'translateY(-2px)', borderColor: alpha(accent, 0.4) } : undefined,
        '&:focus-visible': { boxShadow: theme.fc.focusRing },
        ...sx,
      }}
    >
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
        <Typography variant="eyebrow" sx={{ color: 'text.secondary' }}>
          {loading ? <Skeleton width={90} /> : label}
        </Typography>
        {icon && (
          <Box
            sx={{
              width: hero ? 44 : 36,
              height: hero ? 44 : 36,
              borderRadius: 2.5,
              display: 'grid',
              placeItems: 'center',
              color: accent,
              bgcolor: alpha(accent, 0.12),
              border: `1px solid ${alpha(accent, 0.2)}`,
              flexShrink: 0,
              '& svg': { fontSize: hero ? 24 : 20 },
            }}
          >
            {icon}
          </Box>
        )}
      </Stack>

      <Box sx={{ mt: hero ? 2 : 1.25, display: 'flex', alignItems: 'baseline', gap: 0.75, flexWrap: 'wrap' }}>
        {loading ? (
          <Skeleton width={120} height={hero ? 64 : 44} />
        ) : (
          <>
            <Typography variant="stat" className="fc-num" sx={{ fontSize: hero ? { xs: '3rem', md: '3.75rem' } : '2.25rem', color: 'text.primary' }}>
              {value ?? '—'}
            </Typography>
            {unit && (
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {unit}
              </Typography>
            )}
          </>
        )}
      </Box>

      {(delta !== undefined || deltaLabel) && !loading && (
        <Box sx={{ mt: 1 }}>
          <DeltaChip value={delta} invert={invertDelta} label={deltaLabel} />
        </Box>
      )}

      {sparkline?.length > 1 && !loading && (
        <Box sx={{ mt: 'auto', pt: 2, mx: -0.5 }}>
          <Sparkline data={sparkline} color={accent} height={hero ? 56 : 40} />
        </Box>
      )}
      {footer && <Box sx={{ mt: 'auto', pt: 2 }}>{footer}</Box>}
    </Card>
  )
}
