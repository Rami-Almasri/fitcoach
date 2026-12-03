import { useEffect, useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography, alpha, useTheme } from '@mui/material'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded'
import { useTranslation } from 'react-i18next'

/**
 * Controlled confirmation dialog. Usually used through `useConfirm()`; render directly for custom flows.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {string} [props.title]
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.consequence]  Warning block for destructive actions ("This cannot be undone…").
 * @param {boolean} [props.destructive]          Red styling + warning icon.
 * @param {string} [props.confirmText]
 * @param {string} [props.cancelText]
 * @param {string} [props.typeToConfirm]         User must type this exact text to enable confirm.
 * @param {boolean} [props.loading]
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onCancel
 */
export default function ConfirmDialog({ open, title, description, consequence, destructive = false, confirmText, cancelText, typeToConfirm, loading = false, onConfirm, onCancel }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [typed, setTyped] = useState('')
  useEffect(() => {
    if (open) setTyped('')
  }, [open])

  const color = destructive ? theme.palette.error.main : theme.fc.brand.primary
  const Icon = destructive ? WarningAmberRoundedIcon : HelpOutlineRoundedIcon
  const blocked = Boolean(typeToConfirm) && typed.trim() !== typeToConfirm

  return (
    <Dialog open={open} onClose={loading ? undefined : onCancel} maxWidth="xs" fullWidth aria-labelledby="fc-confirm-title">
      <Box sx={{ px: 3, pt: 3 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color, bgcolor: alpha(color, 0.12), border: `1px solid ${alpha(color, 0.25)}` }}>
          <Icon />
        </Box>
      </Box>
      <DialogTitle id="fc-confirm-title" sx={{ pt: 2 }}>
        {title || (destructive ? t('confirm.deleteTitle') : t('confirm.title'))}
      </DialogTitle>
      <DialogContent>
        {description && (
          <Typography variant="body2" color="text.secondary" component="div">
            {description}
          </Typography>
        )}
        {consequence && (
          <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.error.main, 0.08), border: `1px solid ${alpha(theme.palette.error.main, 0.2)}` }}>
            <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 500 }} component="div">
              {consequence}
            </Typography>
          </Box>
        )}
        {typeToConfirm && (
          <TextField sx={{ mt: 2 }} size="small" autoFocus label={t('confirm.typeToConfirm', { text: typeToConfirm })} value={typed} onChange={(e) => setTyped(e.target.value)} />
        )}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onCancel} disabled={loading}>
          {cancelText || t('common.cancel')}
        </Button>
        <Button variant="contained" color={destructive ? 'error' : 'primary'} onClick={onConfirm} disabled={blocked || loading} autoFocus={!typeToConfirm}>
          {loading ? t('common.working') : confirmText || (destructive ? t('common.delete') : t('common.confirm'))}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
