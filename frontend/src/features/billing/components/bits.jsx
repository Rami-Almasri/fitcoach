import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { UserAvatar } from '../../../components'
import { daysUntil } from '../constants'

export const methodLabel = (t, m) => (m ? t(`billing.method.${m}`, { defaultValue: m }) : '—')
export const providerLabel = (t, p) => (p ? t(`billing.provider.${p}`, { defaultValue: p }) : '—')

/** Player avatar + name + email cell. */
export function PlayerCell({ player, size = 32 }) {
  const { t } = useTranslation()
  if (!player) return <Typography variant="body2" color="text.secondary">{t('billing.common.noPlayer')}</Typography>
  return <UserAvatar user={player} size={size} showName subtitle={player.email} />
}

/**
 * Period-end date with "expires in N days" emphasis (≤7 days warning, past = muted).
 * @param {{ date: string|null, live?: boolean, align?: 'start'|'end' }} props
 */
export function PeriodEnd({ date, live = true, dense = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate } = useFormat()
  if (!date) return <Typography variant="body2" color="text.secondary">—</Typography>
  const days = daysUntil(date)
  const soon = live && days !== null && days >= 0 && days <= 7
  const color = !live || days < 0 ? theme.palette.text.secondary : soon ? theme.palette.warning.main : theme.palette.text.secondary
  const note = !live ? null : days < 0 ? t('billing.common.expiredAgo') : days === 0 ? t('billing.common.today') : t('billing.common.expiresIn', { count: days })
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }} className="fc-num">
        {formatDate(date)}
      </Typography>
      {note && !dense && (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color, fontSize: '0.75rem', fontWeight: soon ? 700 : 500, ...(soon && { px: 0.75, py: 0.1, borderRadius: 1, bgcolor: alpha(color, 0.12), width: 'fit-content' }) }}>
          {soon && <ScheduleRoundedIcon sx={{ fontSize: 13 }} />}
          {note}
        </Box>
      )}
    </Stack>
  )
}

/** Right-aligned money with optional muted secondary line. */
export function MoneyCell({ amount, currency, secondary, strong = true }) {
  const { formatCurrency } = useFormat()
  return (
    <Stack spacing={0.25} alignItems="flex-end">
      <Typography variant="body2" className="fc-num" sx={{ fontWeight: strong ? 700 : 500, whiteSpace: 'nowrap' }}>
        {formatCurrency(amount, currency)}
      </Typography>
      {secondary && (
        <Typography variant="caption" color="text.secondary" className="fc-num" sx={{ whiteSpace: 'nowrap' }}>
          {secondary}
        </Typography>
      )}
    </Stack>
  )
}

/** Labelled totals row for invoice summaries. */
export function TotalsRow({ label, value, strong, muted, color }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ py: 0.5 }}>
      <Typography variant={strong ? 'subtitle1' : 'body2'} color={muted ? 'text.secondary' : 'text.primary'} sx={{ fontWeight: strong ? 700 : 500 }}>
        {label}
      </Typography>
      <Typography variant={strong ? 'subtitle1' : 'body2'} className="fc-num" sx={{ fontWeight: strong ? 800 : 600, color }}>
        {value}
      </Typography>
    </Stack>
  )
}
