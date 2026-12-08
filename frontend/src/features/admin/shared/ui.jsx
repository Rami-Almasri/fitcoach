import { useState } from 'react'
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, Stack, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import MonitorWeightRoundedIcon from '@mui/icons-material/MonitorWeightRounded'
import PoolRoundedIcon from '@mui/icons-material/PoolRounded'
import DirectionsBikeRoundedIcon from '@mui/icons-material/DirectionsBikeRounded'
import SportsMmaRoundedIcon from '@mui/icons-material/SportsMmaRounded'
import SpaRoundedIcon from '@mui/icons-material/SpaRounded'
import HealingRoundedIcon from '@mui/icons-material/HealingRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import GymSwitcher from './GymSwitcher'

/**
 * Presentational icon map for lookup `icon` names (Material icon names from the API).
 * Unknown names fall back to a flag icon — add more mappings here as the catalogue grows.
 */
const ICONS = {
  fitness_center: FitnessCenterRoundedIcon,
  local_fire_department: LocalFireDepartmentRoundedIcon,
  bolt: BoltRoundedIcon,
  directions_run: DirectionsRunRoundedIcon,
  favorite: FavoriteRoundedIcon,
  sports: SportsRoundedIcon,
  emoji_events: EmojiEventsRoundedIcon,
  self_improvement: SelfImprovementRoundedIcon,
  monitor_weight: MonitorWeightRoundedIcon,
  pool: PoolRoundedIcon,
  directions_bike: DirectionsBikeRoundedIcon,
  sports_mma: SportsMmaRoundedIcon,
  spa: SpaRoundedIcon,
  healing: HealingRoundedIcon,
  trending_up: TrendingUpRoundedIcon,
  star: StarRoundedIcon,
}
export const KNOWN_ICONS = Object.keys(ICONS)

export function LookupIcon({ name, color, size = 32, sx }) {
  const theme = useTheme()
  const Icon = ICONS[name] || FlagRoundedIcon
  const c = color || theme.palette.primary.main
  return (
    <Box sx={{ width: size, height: size, borderRadius: size > 28 ? 2.5 : 1.5, display: 'grid', placeItems: 'center', flexShrink: 0, color: c, bgcolor: alpha(c, 0.14), border: `1px solid ${alpha(c, 0.25)}`, '& svg': { fontSize: size * 0.58 }, ...sx }}>
      <Icon />
    </Box>
  )
}

/** Coloured goal chip ({ name, icon, color }). */
export function GoalChip({ goal, size = 'small' }) {
  const theme = useTheme()
  if (!goal) return <Typography variant="body2" color="text.disabled">—</Typography>
  const c = goal.color || theme.palette.secondary.main
  const Icon = ICONS[goal.icon] || FlagRoundedIcon
  return (
    <Chip
      size={size}
      icon={<Icon sx={{ color: `${c} !important`, fontSize: 16 }} />}
      label={goal.name}
      sx={{ bgcolor: alpha(c, 0.12), border: `1px solid ${alpha(c, 0.3)}`, color: 'text.primary', fontWeight: 600 }}
    />
  )
}

/** Page header that also shows the super-admin gym switcher. */
export function AdminPageHeader({ actions, switcher = true, ...props }) {
  return (
    <PageHeader
      {...props}
      actions={
        actions || switcher ? (
          <>
            {switcher && <GymSwitcher />}
            {actions}
          </>
        ) : undefined
      }
    />
  )
}

/** Players vs capacity bar. */
export function CapacityBar({ value = 0, max, compact = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : null
  const color = pct === null ? theme.palette.info.main : pct >= 100 ? theme.palette.error.main : pct >= 80 ? theme.palette.warning.main : theme.palette.success.main
  return (
    <Box sx={{ minWidth: compact ? 90 : 140 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
        <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>
          {value}
          <Typography component="span" variant="caption" color="text.secondary">
            {' '}/ {max || '∞'}
          </Typography>
        </Typography>
        {pct !== null && !compact && (
          <Typography variant="caption" color="text.secondary">
            {pct}%
          </Typography>
        )}
      </Stack>
      <Tooltip title={max ? t('admin.coaches.capacityTip', { value, max }) : t('admin.coaches.noCapacity')}>
        <LinearProgress
          variant="determinate"
          value={pct ?? 100}
          sx={{ mt: 0.5, height: 6, borderRadius: 3, bgcolor: alpha(color, 0.15), '& .MuiLinearProgress-bar': { bgcolor: pct === null ? alpha(color, 0.35) : color, borderRadius: 3 } }}
        />
      </Tooltip>
    </Box>
  )
}

/** Dialog asking for a reason (required or optional). Resolves via onSubmit(reason). */
export function ReasonDialog({ open, title, description, required = false, confirmText, onClose, onSubmit, loading }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const invalid = required && !reason.trim()
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="xs" TransitionProps={{ onExited: () => setReason('') }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {description}
          </Typography>
        )}
        <TextField autoFocus fullWidth multiline minRows={3} label={t('admin.common.reason')} required={required} value={reason} onChange={(e) => setReason(e.target.value)} inputProps={{ maxLength: 255 }} helperText={`${reason.length}/255`} />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={loading}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" color="error" disabled={invalid || loading} onClick={() => onSubmit(reason.trim())}>
          {confirmText || t('common.confirm')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/** Small uppercase badge. */
export function Badge({ children, color = 'secondary', sx }) {
  const theme = useTheme()
  const c = theme.palette[color]?.main || color
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 0.875, py: 0.25, borderRadius: 1.25, fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: c, bgcolor: alpha(c, 0.12), border: `1px solid ${alpha(c, 0.22)}`, whiteSpace: 'nowrap', ...sx }}>
      {children}
    </Box>
  )
}

/** Tag chips list. */
export function TagList({ tags = [], max = 3 }) {
  if (!tags?.length) return <Typography variant="body2" color="text.disabled">—</Typography>
  return (
    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
      {tags.slice(0, max).map((tg) => (
        <Chip key={tg} label={tg} size="small" variant="outlined" sx={{ height: 22, fontSize: '0.75rem' }} />
      ))}
      {tags.length > max && <Chip size="small" label={`+${tags.length - max}`} sx={{ height: 22, fontSize: '0.75rem' }} />}
    </Stack>
  )
}

/** "player.created" → translated label if available, else humanised. */
export function useActionLabel() {
  const { t } = useTranslation()
  return (action) => {
    const key = String(action || '')
    const readable = key.replace(/[._]/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
    return t(`admin.audit.actions.${key.replace(/\./g, '_')}`, { defaultValue: readable })
  }
}

/** Colour for an audit action verb (presentational). */
export function actionColor(action) {
  const verb = String(action || '').split('.').pop()
  if (/delete|destroy|suspend|fail|revoke|remove/.test(verb)) return 'error'
  if (/create|activate|restore|assign|achiev|import/.test(verb)) return 'success'
  if (/update|change|roles|reset/.test(verb)) return 'info'
  if (/login|logout/.test(verb)) return 'secondary'
  return 'primary'
}

/** Label for an arbitrary key: `admin.keys.<key>` if translated, else humanised. */
export function humanizeStat(t, key) {
  const s = String(key || '').replace(/[_.-]+/g, ' ').trim()
  return t(`admin.keys.${key}`, { defaultValue: s.charAt(0).toUpperCase() + s.slice(1) })
}
