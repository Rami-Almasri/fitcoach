import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../../../components/display/UserAvatar'
import { flipInRtl } from '../../../components/rtl'
import useFormat from '../../../hooks/useFormat'
import { SEVERITY_COLOR, alertText } from './alertUtils'

/** One alert: severity rail, player avatar, localized message, link to the player profile. */
export default function AlertRow({ alert, showTime = false, dense = false }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatRelative } = useFormat()
  const color = theme.palette[SEVERITY_COLOR[alert.severity] || 'info'].main
  return (
    <Box
      component={alert.player?.id ? RouterLink : 'div'}
      to={alert.player?.id ? `/coach/players/${alert.player.id}` : undefined}
      sx={{
        display: 'flex', alignItems: 'center', gap: 1.5, py: dense ? 1 : 1.5, px: 1.5, borderRadius: 3, textDecoration: 'none', color: 'text.primary',
        position: 'relative', border: `1px solid ${theme.fc.border}`, bgcolor: alpha(color, 0.05),
        '&::before': { content: '""', position: 'absolute', insetInlineStart: 0, top: 10, bottom: 10, width: 3, borderRadius: 3, bgcolor: color },
        '&:hover': { borderColor: alpha(color, 0.5), bgcolor: alpha(color, 0.09) },
        '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' },
      }}
    >
      <UserAvatar name={alert.player?.name} src={alert.player?.avatar_url} size={dense ? 32 : 40} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{alertText(t, alert)}</Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }}>
          <Typography variant="caption" sx={{ color, fontWeight: 700 }}>{t(`progress.alerts.sev.${alert.severity}`)}</Typography>
          <Typography variant="caption" color="text.secondary">· {t(`progress.alerts.types.${alert.type}`, { defaultValue: alert.type })}</Typography>
          {showTime && alert.created_at && <Typography variant="caption" color="text.secondary">· {formatRelative(alert.created_at)}</Typography>}
        </Stack>
      </Box>
      {alert.player?.id && <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary', ...flipInRtl }} />}
    </Box>
  )
}
