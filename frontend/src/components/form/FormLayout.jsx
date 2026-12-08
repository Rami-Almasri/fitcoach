import { Box, Button, CircularProgress, Grid2 as Grid, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

/**
 * Two-column form section: title/description on the start side (md+), fields on the other.
 * @param {{ title: React.ReactNode, description?: React.ReactNode, children: React.ReactNode, divider?: boolean }} props
 */
export function FormSection({ title, description, children, divider = true, sx }) {
  return (
    <Grid container spacing={{ xs: 2, md: 4 }} sx={{ py: { xs: 2.5, md: 3.5 }, borderBottom: divider ? 1 : 0, borderColor: 'divider', '&:first-of-type': { pt: 0 }, '&:last-of-type': { borderBottom: 0 }, ...sx }}>
      <Grid size={{ xs: 12, md: 4 }}>
        <Typography variant="h6" component="h3">
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Grid>
      <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={2.25}>{children}</Stack>
      </Grid>
    </Grid>
  )
}

/**
 * Save / cancel bar. `sticky` pins it to the bottom of the viewport on long forms.
 * @param {{ loading?: boolean, onCancel?: () => void, submitLabel?: string, cancelLabel?: string, disabled?: boolean,
 *   sticky?: boolean, extra?: React.ReactNode }} props
 */
export function FormActions({ loading = false, onCancel, submitLabel, cancelLabel, disabled = false, sticky = false, extra, sx }) {
  const { t } = useTranslation()
  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        pt: 2.5,
        ...(sticky && { position: 'sticky', bottom: 0, zIndex: 2, py: 1.5, mt: 2, bgcolor: 'background.default', borderTop: 1, borderColor: 'divider' }),
        ...sx,
      }}
    >
      {extra && <Box sx={{ marginInlineEnd: 'auto' }}>{extra}</Box>}
      {onCancel && (
        <Button variant="outlined" color="inherit" onClick={onCancel} disabled={loading}>
          {cancelLabel || t('common.cancel')}
        </Button>
      )}
      <Button type="submit" variant="contained" disabled={loading || disabled} startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}>
        {loading ? t('common.saving') : submitLabel || t('common.save')}
      </Button>
    </Box>
  )
}
