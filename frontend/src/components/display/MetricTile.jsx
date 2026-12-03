import { Box, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import Sparkline from '../charts/Sparkline'
import DeltaChip from './DeltaChip'

/**
 * Compact metric tile for dense grids (e.g. body metrics, weekly volume).
 *
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {React.ReactNode} props.value
 * @param {React.ReactNode} [props.unit]
 * @param {React.ReactNode} [props.icon]
 * @param {number} [props.delta]
 * @param {boolean} [props.invertDelta]
 * @param {number[]} [props.trend]            Sparkline series.
 * @param {number} [props.progress]           0–100 → progress bar under the value.
 * @param {string} [props.color]              Any CSS color; defaults to brand primary.
 * @param {React.ReactNode} [props.hint]      Muted helper text.
 */
export default function MetricTile({ label, value, unit, icon, delta, invertDelta, trend, progress, color, hint, sx }) {
  const theme = useTheme()
  const c = color || theme.fc.brand.primary
  return (
    <Box sx={{ p: 2, borderRadius: 3.5, border: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.raised, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1, ...sx }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        {icon && <Box sx={{ color: c, display: 'flex', '& svg': { fontSize: 18 } }}>{icon}</Box>}
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, flex: 1 }} noWrap>
          {label}
        </Typography>
        {delta !== undefined && <DeltaChip value={delta} invert={invertDelta} />}
      </Stack>
      <Stack direction="row" alignItems="flex-end" spacing={1.5}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, flexShrink: 0 }}>
          <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.75rem' }}>
            {value ?? '—'}
          </Typography>
          {unit && (
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {unit}
            </Typography>
          )}
        </Box>
        {trend?.length > 1 && (
          <Box sx={{ flex: 1, minWidth: 40 }}>
            <Sparkline data={trend} color={c} height={30} />
          </Box>
        )}
      </Stack>
      {progress !== undefined && (
        <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, progress))} sx={{ height: 6, bgcolor: alpha(c, 0.12), '& .MuiLinearProgress-bar': { bgcolor: c } }} />
      )}
      {hint && (
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      )}
    </Box>
  )
}
