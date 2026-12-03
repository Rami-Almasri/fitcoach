import { useId } from 'react'
import { Box, Typography, alpha, useTheme } from '@mui/material'

/**
 * Circular progress ring (Whoop-style) with centered label.
 *
 * @param {object} props
 * @param {number} props.value                0–max
 * @param {number} [props.max=100]
 * @param {number} [props.size=120]           px
 * @param {number} [props.thickness=10]       px
 * @param {string} [props.color]              Defaults to brand primary; gradient to accent.
 * @param {React.ReactNode} [props.label]     Center main text (defaults to percentage).
 * @param {React.ReactNode} [props.caption]   Center small text below label.
 * @param {boolean} [props.glow=true]
 * @param {string} [props['aria-label']]
 */
export default function RingProgress({ value = 0, max = 100, size = 120, thickness = 10, color, label, caption, glow = true, sx, ...rest }) {
  const theme = useTheme()
  const id = useId().replace(/:/g, '')
  const c = color || theme.fc.brand.primary
  const pct = Math.max(0, Math.min(1, max ? Number(value) / max : 0))
  const r = (size - thickness) / 2
  const circ = 2 * Math.PI * r
  return (
    <Box
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Number(value) || 0}
      aria-label={rest['aria-label']}
      sx={{ position: 'relative', width: size, height: size, flexShrink: 0, ...sx }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`rg-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c} />
            <stop offset="100%" stopColor={color ? c : theme.fc.brand.accent} />
          </linearGradient>
          {glow && (
            <filter id={`rf-${id}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={thickness / 2.5} />
            </filter>
          )}
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={alpha(theme.palette.text.primary, 0.08)} strokeWidth={thickness} />
        {glow && pct > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c} strokeOpacity={0.35} strokeWidth={thickness} strokeLinecap="round" strokeDasharray={`${circ * pct} ${circ}`} filter={`url(#rf-${id})`} />
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#rg-${id})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          style={{ transition: 'stroke-dasharray .8s cubic-bezier(0.2,0.8,0.2,1)' }}
        />
      </svg>
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <Typography variant="stat" className="fc-num" sx={{ fontSize: size * 0.24, lineHeight: 1 }}>
          {label ?? `${Math.round(pct * 100)}%`}
        </Typography>
        {caption && (
          <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, fontWeight: 600, maxWidth: size * 0.7 }} noWrap>
            {caption}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

/**
 * Card wrapper: ring on the start side, title/description/extra on the other.
 * @param {{ title: React.ReactNode, description?: React.ReactNode, children?: React.ReactNode } & object} props  ring props pass through.
 */
export function RingProgressCard({ title, description, children, sx, ...ring }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, p: 2.5, borderRadius: 4, border: 1, borderColor: 'divider', bgcolor: 'background.paper', ...sx }}>
      <RingProgress size={104} thickness={9} {...ring} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h5">{title}</Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
        {children && <Box sx={{ mt: 1.5 }}>{children}</Box>}
      </Box>
    </Box>
  )
}
