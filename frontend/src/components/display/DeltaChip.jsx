import { Box, alpha, useTheme } from '@mui/material'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import { formatNumber } from '../../utils/format'
import { useTranslation } from 'react-i18next'

/**
 * Small trend pill: ▲ 12% / ▼ 3%.
 * @param {{ value: number, suffix?: string, invert?: boolean, label?: string }} props
 *   invert: true when a decrease is good (e.g. body fat, resting HR).
 */
export default function DeltaChip({ value, suffix = '%', invert = false, label, sx }) {
  const theme = useTheme()
  const { i18n } = useTranslation()
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null
  const n = Number(value)
  const up = n > 0
  const flat = n === 0
  const good = flat ? null : invert ? !up : up
  const color = good === null ? theme.palette.text.secondary : good ? theme.palette.success.main : theme.palette.error.main
  const Icon = up ? ArrowUpwardRoundedIcon : ArrowDownwardRoundedIcon
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, px: 0.75, py: 0.25, borderRadius: 1.5, fontSize: '0.75rem', fontWeight: 700, color, bgcolor: alpha(color, 0.12), whiteSpace: 'nowrap', ...sx }}
    >
      {!flat && <Icon sx={{ fontSize: 13 }} />}
      <span className="fc-num">
        {formatNumber(Math.abs(n), { locale: i18n.language, maximumFractionDigits: 1 })}
        {suffix}
      </span>
      {label && <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, marginInlineStart: 0.5 }}>{label}</Box>}
    </Box>
  )
}
