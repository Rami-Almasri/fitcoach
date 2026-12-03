import { Box, alpha, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'

/**
 * Status pill. Colors come from a `map` prop — no business statuses are hardcoded here.
 *
 * @example
 * const MEMBERSHIP_STATUS = { active: { color: 'success', labelKey: 'status.active' }, expired: { color: 'error' } }
 * <StatusChip status={row.status} map={MEMBERSHIP_STATUS} />
 *
 * @param {object} props
 * @param {string} props.status
 * @param {Record<string, { color?: 'default'|'primary'|'secondary'|'success'|'warning'|'error'|'info', label?: string, labelKey?: string }>} [props.map]
 * @param {React.ReactNode} [props.label]    Explicit label (e.g. localized label from API) — wins over map.
 * @param {'small'|'medium'} [props.size]
 * @param {boolean} [props.dot=true]
 */
export default function StatusChip({ status, map = {}, label, size = 'small', dot = true, sx }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const cfg = map[status] || {}
  const key = cfg.color || 'default'
  const c = key === 'default' ? theme.palette.text.secondary : key === 'primary' ? theme.palette.primary.main : key === 'secondary' ? theme.palette.secondary.main : theme.palette[key]?.main || theme.palette.text.secondary
  const text = label ?? cfg.label ?? (cfg.labelKey ? t(cfg.labelKey) : t(`status.${status}`, { defaultValue: String(status ?? '').replace(/_/g, ' ') }))
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: size === 'small' ? 1 : 1.25,
        height: size === 'small' ? 24 : 28,
        borderRadius: 1.5,
        fontSize: size === 'small' ? '0.75rem' : '0.8125rem',
        fontWeight: 600,
        color: c,
        bgcolor: alpha(c, 0.12),
        border: `1px solid ${alpha(c, 0.2)}`,
        whiteSpace: 'nowrap',
        textTransform: 'capitalize',
        ...sx,
      }}
    >
      {dot && <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: c, boxShadow: `0 0 0 3px ${alpha(c, 0.18)}` }} />}
      {text}
    </Box>
  )
}
