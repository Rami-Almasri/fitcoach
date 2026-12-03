import { useId } from 'react'
import { useTheme } from '@mui/material'

/**
 * Tiny dependency-free SVG sparkline (area + line). Mirrors in RTL.
 * @param {{ data: number[], color?: string, height?: number, strokeWidth?: number, fill?: boolean }} props
 */
export default function Sparkline({ data = [], color, height = 40, strokeWidth = 2, fill = true, sx }) {
  const theme = useTheme()
  const id = useId().replace(/:/g, '')
  const values = data.map(Number).filter((n) => Number.isFinite(n))
  if (values.length < 2) return null
  const c = color || theme.fc.brand.primary
  const w = 100
  const h = 32
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 2 - ((v - min) / range) * (h - 4)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `${line} L${w},${h} L0,${h} Z`
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      width="100%"
      height={height}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible', transform: theme.direction === 'rtl' ? 'scaleX(-1)' : undefined, ...sx }}
    >
      <defs>
        <linearGradient id={`sg-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={c} stopOpacity="0.35" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#sg-${id})`} />}
      <path d={line} fill="none" stroke={c} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
