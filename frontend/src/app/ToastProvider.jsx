import { forwardRef, useCallback, useMemo } from 'react'
import { SnackbarContent, SnackbarProvider, closeSnackbar, useSnackbar } from 'notistack'
import { Box, IconButton, Typography, alpha, useTheme } from '@mui/material'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded'
import InfoRoundedIcon from '@mui/icons-material/InfoRounded'
import WarningRoundedIcon from '@mui/icons-material/WarningRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useTranslation } from 'react-i18next'

const ICONS = { success: CheckCircleRoundedIcon, error: ErrorRoundedIcon, warning: WarningRoundedIcon, info: InfoRoundedIcon, default: InfoRoundedIcon }

const Toast = forwardRef(function Toast({ id, message, variant = 'default', title }, ref) {
  const theme = useTheme()
  const { t } = useTranslation()
  const color = variant === 'default' ? theme.palette.text.primary : theme.palette[variant].main
  const Icon = ICONS[variant] || InfoRoundedIcon
  return (
    <SnackbarContent ref={ref} role={variant === 'error' ? 'alert' : 'status'}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 1.5,
          minWidth: { xs: 'calc(100vw - 32px)', sm: 340 },
          maxWidth: 440,
          p: 1.5,
          pr: 1,
          borderRadius: 3,
          bgcolor: theme.fc.surface.raised,
          border: `1px solid ${theme.fc.borderStrong}`,
          boxShadow: theme.palette.mode === 'dark' ? '0 18px 50px -12px rgba(0,0,0,.75)' : '0 18px 50px -12px rgba(15,20,25,.22)',
          position: 'relative',
          overflow: 'hidden',
          '&::before': { content: '""', position: 'absolute', insetBlock: 0, insetInlineStart: 0, width: 3, bgcolor: color },
        }}
      >
        <Box sx={{ width: 30, height: 30, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.14), color, flexShrink: 0 }}>
          <Icon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, pt: 0.5 }}>
          {title && <Typography variant="subtitle2">{title}</Typography>}
          <Typography variant="body2" sx={{ color: title ? 'text.secondary' : 'text.primary', wordBreak: 'break-word' }}>
            {message}
          </Typography>
        </Box>
        <IconButton size="small" aria-label={t('common.close')} onClick={() => closeSnackbar(id)} sx={{ color: 'text.secondary' }}>
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
    </SnackbarContent>
  )
})

/** Mounts the toast host. Use `useToast()` anywhere below it. */
export function ToastProvider({ children }) {
  const components = useMemo(() => ({ default: Toast, success: Toast, error: Toast, warning: Toast, info: Toast }), [])
  return (
    <SnackbarProvider maxSnack={4} autoHideDuration={4500} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} Components={components} preventDuplicate>
      {children}
    </SnackbarProvider>
  )
}

/**
 * Toast API: `const toast = useToast(); toast.success('Saved'); toast.error(errOrMessage)`.
 * `error()` accepts an ApiError / Error and uses its message. Optional 2nd arg: notistack options (`{ title, persist, autoHideDuration }`).
 */
export function useToast() {
  const { enqueueSnackbar } = useSnackbar()
  const { t } = useTranslation()
  const show = useCallback(
    (variant) =>
      (message, options = {}) => {
        const text = typeof message === 'string' ? message : message?.message || t('errors.generic')
        return enqueueSnackbar(text, { variant, ...options })
      },
    [enqueueSnackbar, t],
  )
  return useMemo(() => ({ success: show('success'), error: show('error'), info: show('info'), warning: show('warning'), close: closeSnackbar }), [show])
}
