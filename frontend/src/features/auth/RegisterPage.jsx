import { useState } from 'react'
import { Alert, Box, Button, CircularProgress, Link, Stack, Typography } from '@mui/material'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import { useBootstrap } from '../../app/BootstrapProvider'
import { FormPasswordField, FormTextField, useServerErrors } from '../../components/form'
import LoadingState from '../../components/feedback/LoadingState'
import AuthHeading from './AuthHeading'

/** Self-registration (only when `registration_enabled` in public bootstrap). */
export default function RegisterPage() {
  const { t, i18n } = useTranslation()
  const { loginWithToken } = useAuth()
  const { data: bootstrap, isLoading, gymSlug } = useBootstrap()
  const navigate = useNavigate()
  const [done, setDone] = useState(false)
  const { control, handleSubmit, setError, getValues, formState } = useForm({
    defaultValues: { first_name: '', last_name: '', email: '', password: '', password_confirmation: '' },
  })
  const handleErrors = useServerErrors(setError)

  if (isLoading) return <LoadingState />

  if (!bootstrap?.registration_enabled) {
    return (
      <Box>
        <AuthHeading title={t('auth.register.closedTitle')} subtitle={t('auth.register.closedText')} />
        <Button component={RouterLink} to="/login" variant="contained" size="large" fullWidth>
          {t('auth.backToLogin')}
        </Button>
      </Box>
    )
  }

  const onSubmit = async (values) => {
    try {
      const res = await authApi.register({ ...values, locale: i18n.language, gym: gymSlug || undefined })
      if (res?.token) {
        const user = await loginWithToken(res.token, res.user)
        navigate(landingPathFor(user), { replace: true })
      } else setDone(true)
    } catch (err) {
      handleErrors(err)
    }
  }

  if (done) {
    return (
      <Box>
        <AuthHeading title={t('auth.register.doneTitle')} subtitle={t('auth.register.doneText')} />
        <Button component={RouterLink} to="/login" variant="contained" size="large" fullWidth>
          {t('auth.signIn')}
        </Button>
      </Box>
    )
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
      <AuthHeading eyebrow={t('auth.register.eyebrow')} title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} />
      {formState.errors.root && <Alert severity="error">{formState.errors.root.message}</Alert>}
      <Stack spacing={2.25}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormTextField name="first_name" control={control} label={t('account.firstName')} autoComplete="given-name" autoFocus required />
          <FormTextField name="last_name" control={control} label={t('account.lastName')} autoComplete="family-name" required />
        </Stack>
        <FormTextField name="email" control={control} label={t('auth.email')} type="email" autoComplete="email" required slotProps={{ htmlInput: { dir: 'ltr' } }} />
        <FormPasswordField name="password" control={control} label={t('auth.password')} autoComplete="new-password" required showStrength rules={{ minLength: { value: 8, message: t('form.minLength', { count: 8 }) } }} />
        <FormPasswordField name="password_confirmation" control={control} label={t('auth.confirmPassword')} autoComplete="new-password" required rules={{ validate: (v) => v === getValues('password') || t('form.passwordMismatch') }} />
        <Button type="submit" size="large" variant="contained" fullWidth disabled={formState.isSubmitting} startIcon={formState.isSubmitting ? <CircularProgress size={18} color="inherit" /> : null}>
          {t('auth.createAccount')}
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
        {t('auth.haveAccount')}{' '}
        <Link component={RouterLink} to="/login">
          {t('auth.signIn')}
        </Link>
      </Typography>
    </Box>
  )
}
