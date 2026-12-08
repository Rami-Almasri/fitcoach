import { useState } from 'react'
import { Box, Button, CircularProgress, Link, Stack, Typography, alpha, useTheme } from '@mui/material'
import MarkEmailReadRoundedIcon from '@mui/icons-material/MarkEmailReadRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { FormTextField, useServerErrors } from '../../components/form'
import { flipInRtl } from '../../components/rtl'
import AuthHeading from './AuthHeading'

export default function ForgotPasswordPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const [sentTo, setSentTo] = useState(null)
  const { control, handleSubmit, setError, formState } = useForm({ defaultValues: { email: '' } })
  const handleErrors = useServerErrors(setError)

  const onSubmit = async (values) => {
    try {
      await authApi.forgotPassword(values)
      setSentTo(values.email)
    } catch (err) {
      handleErrors(err)
    }
  }

  const back = (
    <Link component={RouterLink} to="/login" variant="body2" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 3 }}>
      <ArrowBackRoundedIcon fontSize="small" sx={flipInRtl} /> {t('auth.backToLogin')}
    </Link>
  )

  if (sentTo) {
    return (
      <Box>
        <Box sx={{ width: 56, height: 56, borderRadius: 4, display: 'grid', placeItems: 'center', mb: 3, color: theme.fc.brand.primary, bgcolor: alpha(theme.fc.brand.primary, 0.12), border: `1px solid ${alpha(theme.fc.brand.primary, 0.3)}` }}>
          <MarkEmailReadRoundedIcon />
        </Box>
        <AuthHeading title={t('auth.forgot.sentTitle')} subtitle={t('auth.forgot.sentText', { email: sentTo })} />
        <Typography variant="body2" color="text.secondary">
          {t('auth.forgot.sentHint')}
        </Typography>
        {back}
      </Box>
    )
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
      <AuthHeading eyebrow={t('auth.forgot.eyebrow')} title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')} />
      <Stack spacing={2.25}>
        <FormTextField name="email" control={control} label={t('auth.email')} type="email" autoComplete="email" autoFocus required slotProps={{ htmlInput: { dir: 'ltr' } }} />
        <Button type="submit" size="large" variant="contained" fullWidth disabled={formState.isSubmitting} startIcon={formState.isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}>
          {t('auth.forgot.submit')}
        </Button>
      </Stack>
      {back}
    </Box>
  )
}
