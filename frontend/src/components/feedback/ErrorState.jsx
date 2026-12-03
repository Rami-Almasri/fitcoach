import { Box, Button, Stack, Typography, alpha, useTheme } from '@mui/material'
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded'
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { useTranslation } from 'react-i18next'

/**
 * Error state with retry. Pass the ApiError to get a sensible title/message automatically.
 *
 * @param {object} props
 * @param {object} [props.error]          ApiError `{ status, message }`.
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.description]
 * @param {() => void} [props.onRetry]    Shows a Retry button.
 * @param {boolean} [props.compact]
 */
export default function ErrorState({ error, title, description, onRetry, compact = false, sx }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const forbidden = error?.status === 403
  const c = forbidden ? theme.palette.warning.main : theme.palette.error.main
  const Icon = forbidden ? LockRoundedIcon : CloudOffRoundedIcon
  return (
    <Stack alignItems="center" textAlign="center" role="alert" sx={{ py: compact ? 4 : 7, px: 2, ...sx }}>
      <Box sx={{ width: compact ? 48 : 60, height: compact ? 48 : 60, borderRadius: 4, display: 'grid', placeItems: 'center', color: c, bgcolor: alpha(c, 0.1), border: `1px solid ${alpha(c, 0.25)}`, mb: 2 }}>
        <Icon />
      </Box>
      <Typography variant="h5" component="p">
        {title || (forbidden ? t('errors.forbiddenTitle') : t('errors.loadFailed'))}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, maxWidth: 440 }}>
        {description || error?.message || t('errors.generic')}
      </Typography>
      {onRetry && !forbidden && (
        <Button sx={{ mt: 2.5 }} variant="outlined" color="inherit" startIcon={<ReplayRoundedIcon />} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </Stack>
  )
}
