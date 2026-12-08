import { Alert, Box, Stack, Typography } from '@mui/material'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import RingProgress from '../../../components/display/RingProgress'

const BAND_COLOR = { high: 'success', moderate: 'warning', low: 'error' }

/** Readiness score ring + band + "estimate, not medical" disclaimer. `today` = `{score, band, is_estimate, disclaimer}`. */
export default function ReadinessRing({ today, size = 132 }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const color = today?.band ? theme.palette[BAND_COLOR[today.band]].main : undefined
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={2.5} alignItems="center">
        <RingProgress value={today?.score ?? 0} size={size} thickness={11} color={color} label={today?.score ?? '—'} caption={t('progress.recovery.readiness')} aria-label={t('progress.recovery.readiness')} />
        <Box>
          <Typography variant="h4">{today?.band ? t(`progress.recovery.band.${today.band}`) : t('progress.recovery.notLogged')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 280 }}>{today?.band ? t(`progress.recovery.bandText.${today.band}`) : t('progress.recovery.notLoggedText')}</Typography>
        </Box>
      </Stack>
      <Alert severity="info" variant="outlined" icon={<InfoOutlinedIcon />} sx={{ alignItems: 'center' }}>{t('progress.recovery.estimate')}</Alert>
    </Stack>
  )
}
