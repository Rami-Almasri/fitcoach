import { Box, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded'
import TimerRoundedIcon from '@mui/icons-material/TimerRounded'
import StraightenRoundedIcon from '@mui/icons-material/StraightenRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import HourglassBottomRoundedIcon from '@mui/icons-material/HourglassBottomRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import WbSunnyRoundedIcon from '@mui/icons-material/WbSunnyRounded'
import SpaRoundedIcon from '@mui/icons-material/SpaRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import SportsGymnasticsRoundedIcon from '@mui/icons-material/SportsGymnasticsRounded'
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded'
import SportsMartialArtsRoundedIcon from '@mui/icons-material/SportsMartialArtsRounded'
import PoolRoundedIcon from '@mui/icons-material/PoolRounded'
import DirectionsBikeRoundedIcon from '@mui/icons-material/DirectionsBikeRounded'
import SportsHandballRoundedIcon from '@mui/icons-material/SportsHandballRounded'
import LabelRoundedIcon from '@mui/icons-material/LabelRounded'
import { useTranslation } from 'react-i18next'
import { ensureContrast } from '../../../utils/color'

/** Technical enum → icon (tracking types are code-level constants). */
export const TRACKING_ICONS = {
  weight_reps: FitnessCenterRoundedIcon,
  reps: RepeatRoundedIcon,
  time: TimerRoundedIcon,
  distance: StraightenRoundedIcon,
  distance_time: DirectionsRunRoundedIcon,
  weight_time: HourglassBottomRoundedIcon,
}

export function TrackingIcon({ type, ...rest }) {
  const Icon = TRACKING_ICONS[type] || FitnessCenterRoundedIcon
  return <Icon {...rest} />
}

/** Icon keys a category may store (Material Symbols names). Unknown keys fall back to a tag icon. */
export const CATEGORY_ICONS = {
  fitness_center: FitnessCenterRoundedIcon,
  trending_up: TrendingUpRoundedIcon,
  bolt: BoltRoundedIcon,
  self_improvement: SelfImprovementRoundedIcon,
  local_fire_department: LocalFireDepartmentRoundedIcon,
  wb_sunny: WbSunnyRoundedIcon,
  directions_run: DirectionsRunRoundedIcon,
  spa: SpaRoundedIcon,
  center_focus_strong: CenterFocusStrongRoundedIcon,
  favorite: FavoriteRoundedIcon,
  sports_gymnastics: SportsGymnasticsRoundedIcon,
  accessibility_new: AccessibilityNewRoundedIcon,
  sports_martial_arts: SportsMartialArtsRoundedIcon,
  pool: PoolRoundedIcon,
  directions_bike: DirectionsBikeRoundedIcon,
  sports_handball: SportsHandballRoundedIcon,
  timer: TimerRoundedIcon,
}

export function CategoryIcon({ icon, ...rest }) {
  const Icon = CATEGORY_ICONS[icon] || LabelRoundedIcon
  return <Icon {...rest} />
}

export const DIFFICULTY_LEVEL = { beginner: 1, intermediate: 2, advanced: 3 }
export const DIFFICULTY_COLOR = { beginner: 'success', intermediate: 'warning', advanced: 'error' }

/** Three-bar difficulty meter with label. */
export function DifficultyMeter({ value, showLabel = true, size = 'small', onDark = false, sx }) {
  const theme = useTheme()
  const { t } = useTranslation()
  if (!value) return null
  const level = DIFFICULTY_LEVEL[value] || 0
  const c = theme.palette[DIFFICULTY_COLOR[value] || 'primary'].main
  const h = size === 'small' ? [6, 9, 12] : [8, 12, 16]
  return (
    <Stack direction="row" alignItems="center" spacing={0.75} sx={sx} aria-label={t(`exercises.difficulty.${value}`)}>
      <Stack direction="row" alignItems="flex-end" spacing={0.375} aria-hidden>
        {h.map((height, i) => (
          <Box key={i} sx={{ width: size === 'small' ? 3.5 : 4.5, height, borderRadius: 1, bgcolor: i < level ? c : onDark ? alpha('#fff', 0.25) : alpha(theme.palette.text.primary, 0.14) }} />
        ))}
      </Stack>
      {showLabel && (
        <Typography variant="caption" sx={{ fontWeight: 700, color: onDark ? '#fff' : 'text.primary', lineHeight: 1 }}>
          {t(`exercises.difficulty.${value}`)}
        </Typography>
      )}
    </Stack>
  )
}

/** Small tinted pill used for exercise attributes. */
export function MetaPill({ icon, label, color, tooltip, sx }) {
  const theme = useTheme()
  const c = color ? ensureContrast(color, theme.palette.background.paper, 3.2) : theme.palette.text.secondary
  const pill = (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.625,
        height: 28,
        px: 1.25,
        borderRadius: 999,
        fontSize: '0.75rem',
        fontWeight: 600,
        color: color ? c : 'text.primary',
        bgcolor: alpha(c, color ? 0.12 : 0.08),
        border: `1px solid ${alpha(c, color ? 0.28 : 0.16)}`,
        whiteSpace: 'nowrap',
        '& svg': { fontSize: 15 },
        ...sx,
      }}
    >
      {icon}
      {label}
    </Box>
  )
  return tooltip ? <Tooltip title={tooltip}>{pill}</Tooltip> : pill
}

/** Colour dot + name for a muscle. */
export function MuscleDot({ color, size = 8 }) {
  return <Box component="span" sx={{ display: 'inline-block', width: size, height: size, borderRadius: '50%', bgcolor: color || 'primary.main', flexShrink: 0, boxShadow: color ? `0 0 0 3px ${alpha(color, 0.2)}` : undefined }} />
}

/** "1. Do this\n2. Then that" → ['Do this', 'Then that']. */
export function parseSteps(text) {
  if (!text) return []
  return String(text)
    .split(/\r?\n/)
    .map((s) => s.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean)
}

/** Stable small hash for generated artwork. */
export function hashString(s) {
  let h = 0
  const str = String(s || '')
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) | 0
  return Math.abs(h)
}
