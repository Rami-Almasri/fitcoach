import { useEffect, useState } from 'react'
import { Box, Typography, alpha, lighten, darken, useTheme } from '@mui/material'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { GamIcon, tierColor } from '../lib/meta'

const safe = (c, fallback) => (typeof c === 'string' && /^#?[0-9a-f]{3,8}$/i.test(c) ? (c.startsWith('#') ? c : `#${c}`) : fallback)

/**
 * Badge medal: a faceted coin in the badge colour with a tier ring. Locked = greyscale + lock pip.
 * @param {{ badge: object, size?: number, locked?: boolean }} props
 */
export function BadgeMedal({ badge, size = 72, locked = false, className, sx }) {
  const theme = useTheme()
  const tier = tierColor(badge?.tier)
  const c = safe(badge?.color, tier)
  const dark = theme.palette.mode === 'dark'
  return (
    <Box
      aria-hidden
      className={className}
      sx={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        filter: locked ? 'grayscale(1)' : 'none',
        opacity: locked ? (dark ? 0.45 : 0.55) : 1,
        transition: 'transform .25s cubic-bezier(.2,.8,.2,1)',
        ...sx,
      }}
    >
      {/* tier ring */}
      <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(from 210deg, ${lighten(tier, 0.35)}, ${tier}, ${darken(tier, 0.3)}, ${tier}, ${lighten(tier, 0.35)})`, boxShadow: locked ? 'none' : `0 6px 18px -6px ${alpha(c, 0.7)}` }} />
      {/* coin */}
      <Box
        sx={{
          position: 'absolute',
          inset: size * 0.08,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: `radial-gradient(circle at 30% 25%, ${lighten(c, 0.35)} 0%, ${c} 45%, ${darken(c, 0.35)} 100%)`,
          boxShadow: `inset 0 2px 0 ${alpha('#fff', 0.35)}, inset 0 -3px 6px ${alpha('#000', 0.25)}`,
          '& svg': { fontSize: size * 0.44, filter: `drop-shadow(0 1px 1px ${alpha('#000', 0.35)})` },
        }}
      >
        <GamIcon name={badge?.icon} />
      </Box>
      {/* shine */}
      {!locked && <Box sx={{ position: 'absolute', top: size * 0.14, insetInlineStart: size * 0.22, width: size * 0.26, height: size * 0.12, borderRadius: '50%', bgcolor: alpha('#fff', 0.35), transform: 'rotate(-25deg)' }} />}
      {locked && (
        <Box sx={{ position: 'absolute', bottom: -2, insetInlineEnd: -2, width: size * 0.34, height: size * 0.34, minWidth: 20, minHeight: 20, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: theme.fc.surface.raised, border: `2px solid ${theme.fc.surface.paper}`, color: 'text.secondary', '& svg': { fontSize: Math.max(12, size * 0.18) } }}>
          <LockRoundedIcon />
        </Box>
      )}
    </Box>
  )
}

/**
 * Level medal: a glowing shield-like hexagon with the level number.
 * @param {{ level?: object, size?: number }} props
 */
export function LevelMedal({ level, size = 120, sx }) {
  const theme = useTheme()
  const c = safe(level?.color, theme.fc.brand.primary)
  return (
    <Box aria-hidden sx={{ position: 'relative', width: size, height: size * 1.08, flexShrink: 0, ...sx }}>
      <Box sx={{ position: 'absolute', inset: -size * 0.12, borderRadius: '50%', background: `radial-gradient(circle, ${alpha(c, 0.45)} 0%, transparent 65%)`, animation: 'fcLvlPulse 3.2s ease-in-out infinite', '@keyframes fcLvlPulse': { '0%,100%': { opacity: 0.65, transform: 'scale(.96)' }, '50%': { opacity: 1, transform: 'scale(1.04)' } } }} />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          clipPath: 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)',
          background: `linear-gradient(160deg, ${lighten(c, 0.4)} 0%, ${c} 45%, ${darken(c, 0.4)} 100%)`,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: size * 0.07,
          clipPath: 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)',
          background: `linear-gradient(160deg, ${darken(c, 0.15)} 0%, ${darken(c, 0.55)} 100%)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
        }}
      >
        <GamIcon name={level?.icon} sx={{ fontSize: size * 0.2, opacity: 0.9, mb: 0.25 }} />
        <Typography variant="stat" className="fc-num" sx={{ fontSize: size * 0.36, lineHeight: 0.9, color: '#fff', textShadow: `0 2px 8px ${alpha('#000', 0.35)}` }}>
          {level?.number ?? 1}
        </Typography>
      </Box>
    </Box>
  )
}

/**
 * Animated XP bar (fills from 0 on mount) with a gradient and a moving sheen.
 * @param {{ percent: number, color?: string, height?: number, label?: string }} props
 */
export function XpBar({ percent = 0, color, height = 14, label }) {
  const theme = useTheme()
  const c = safe(color, theme.fc.brand.primary)
  const [w, setW] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(Math.max(0, Math.min(100, Number(percent) || 0))))
    return () => cancelAnimationFrame(id)
  }, [percent])
  return (
    <Box role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Number(percent) || 0)} sx={{ position: 'relative', height, borderRadius: height, bgcolor: alpha(theme.palette.text.primary, 0.08), overflow: 'hidden' }}>
      <Box
        sx={{
          position: 'absolute',
          insetBlock: 0,
          insetInlineStart: 0,
          width: `${w}%`,
          borderRadius: height,
          background: `linear-gradient(90deg, ${c}, ${lighten(c, 0.3)})`,
          boxShadow: `0 0 16px ${alpha(c, 0.6)}`,
          transition: 'width 1.2s cubic-bezier(.2,.8,.2,1)',
          overflow: 'hidden',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(90deg, transparent, ${alpha('#fff', 0.45)}, transparent)`,
            transform: 'translateX(-100%)',
            animation: 'fcXpSheen 2.8s ease-in-out 1.2s infinite',
          },
          '@keyframes fcXpSheen': { '0%': { transform: 'translateX(-100%)' }, '60%,100%': { transform: 'translateX(100%)' } },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&::after': { animation: 'none' } },
        }}
      />
    </Box>
  )
}

/** Small "Platform" scope chip for read-only library rows. */
export function ScopeChip({ row, t }) {
  const theme = useTheme()
  const platform = row?.editable === false
  const c = platform ? theme.palette.info.main : theme.fc.brand.primary
  return (
    <Box component="span" title={platform ? t('gamification.platformHint') : undefined} sx={{ display: 'inline-flex', alignItems: 'center', px: 1, height: 22, borderRadius: 1.5, fontSize: '0.7rem', fontWeight: 700, color: c, bgcolor: alpha(c, 0.12), border: `1px solid ${alpha(c, 0.22)}`, whiteSpace: 'nowrap' }}>
      {platform ? t('gamification.platform') : t('gamification.gym')}
    </Box>
  )
}
