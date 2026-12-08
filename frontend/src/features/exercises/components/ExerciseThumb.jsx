import { useState } from 'react'
import { Box, alpha, useTheme } from '@mui/material'
import { TrackingIcon, hashString } from './meta'

/** Accent colour for an exercise: primary muscle colour → first category colour → brand. */
export function exerciseAccent(exercise, theme) {
  return exercise?.primary_muscles?.[0]?.color || exercise?.categories?.[0]?.color || theme.fc.brand.secondary
}

/**
 * Exercise thumbnail, or an elegant generated placeholder (accent gradient, motion arcs and the tracking-type icon)
 * when there is no image. Purely decorative: pass `alt` only when the image carries information.
 *
 * @param {{ exercise: object, src?: string, aspect?: string, iconSize?: number, radius?: number, rounded?: boolean }} props
 */
export default function ExerciseThumb({ exercise, src, aspect = '16 / 10', iconSize = 34, radius, sx, alt = '' }) {
  const theme = useTheme()
  const [broken, setBroken] = useState(false)
  const url = src ?? exercise?.thumbnail_url
  const accent = exerciseAccent(exercise, theme)
  const dark = theme.palette.mode === 'dark'
  const seed = hashString(exercise?.slug || exercise?.name || exercise?.id)
  const rot = (seed % 60) - 30

  return (
    <Box
      sx={{
        position: 'relative',
        aspectRatio: aspect,
        overflow: 'hidden',
        borderRadius: radius ?? 0,
        bgcolor: theme.fc.surface.sunken,
        ...sx,
      }}
    >
      {url && !broken ? (
        <Box component="img" src={url} alt={alt} loading="lazy" onError={() => setBroken(true)} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(120% 90% at ${20 + (seed % 60)}% 0%, ${alpha(accent, dark ? 0.55 : 0.38)} 0%, transparent 62%), radial-gradient(90% 80% at 100% 100%, ${alpha(theme.fc.brand.primary, dark ? 0.14 : 0.2)} 0%, transparent 60%), ${dark ? '#12161C' : '#F1F3F6'}`,
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
            <g transform={`rotate(${rot} 80 50)`} fill="none" stroke={alpha(dark ? '#FFFFFF' : '#0F1419', 0.07)} strokeWidth="1">
              {[18, 30, 42, 54, 66].map((r) => (
                <circle key={r} cx="80" cy="50" r={r} />
              ))}
            </g>
            <path d={`M-10 ${70 + (seed % 15)} C 40 ${40 + (seed % 20)}, 100 ${95 - (seed % 25)}, 170 ${45 + (seed % 20)}`} stroke={alpha(accent, 0.55)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </svg>
          <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <Box
            sx={{
              width: iconSize * 1.9,
              height: iconSize * 1.9,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              color: dark ? '#fff' : theme.palette.text.primary,
              bgcolor: alpha(dark ? '#FFFFFF' : '#FFFFFF', dark ? 0.06 : 0.55),
              border: `1px solid ${alpha(accent, 0.45)}`,
              boxShadow: `0 0 0 6px ${alpha(accent, 0.08)}, 0 10px 30px -10px ${alpha(accent, 0.6)}`,
              backdropFilter: 'blur(6px)',
            }}
          >
            <TrackingIcon type={exercise?.tracking_type} sx={{ fontSize: iconSize }} />
          </Box>
          </Box>
        </Box>
      )}
    </Box>
  )
}
