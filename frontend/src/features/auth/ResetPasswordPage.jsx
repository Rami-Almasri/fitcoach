import { Alert, Box, Button, CircularProgress, Link, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { useToast } from '../../app/ToastProvider'
import { FormPasswordField, FormTextField, useServerErrors } from '../../components/form'
import AuthHeading from './AuthHeading'

/** Reset password from the emailed link: /reset-password?token=...&email=... */
export default function ResetPasswordPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { control, handleSubmit, setError, getValues, formState } = useForm({
    defaultValues: { email: params.get('email') || '', password: '', password_confirmation: '' },
  })
  const handleErrors = useServerErrors(setError, { toastOnValidation: true })

  const onSubmit = async (values) => {
    try {
      await authApi.resetPassword({ ...values, token })
      toast.success(t('auth.reset.success'))
      navigate('/login', { replace: true })
    } catch (err) {
      handleErrors(err)
    }
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
      <AuthHeading eyebrow={t('auth.reset.eyebrow')} title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      {!token && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          {t('auth.reset.missingToken')}{' '}
          <Link component={RouterLink} to="/forgot-password">
            {t('auth.reset.requestNew')}
          </Link>
        </Alert>
      )}
      <Stack spacing={2.25}>
        <FormTextField name="email" control={control} label={t('auth.email')} type="email" autoComplete="email" required slotProps={{ htmlInput: { dir: 'ltr' } }} />
        <FormPasswordField name="password" control={control} label={t('auth.newPassword')} autoComplete="new-password" required showStrength rules={{ minLength: { value: 8, message: t('form.minLength', { count: 8 }) } }} />
        <FormPasswordField
          name="password_confirmation"
          control={control}
          label={t('auth.confirmPassword')}
          autoComplete="new-password"
          required
          rules={{ validate: (v) => v === getValues('password') || t('form.passwordMismatch') }}
        />
        <Button type="submit" size="large" variant="contained" fullWidth disabled={!token || formState.isSubmitting} startIcon={formState.isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}>
          {t('auth.reset.submit')}
        </Button>
      </Stack>
    </Box>
  )
}
