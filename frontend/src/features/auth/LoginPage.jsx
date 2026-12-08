import { useState, Suspense, lazy } from 'react'
import { Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, Link, Stack, Typography } from '@mui/material'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { useForm, Controller } from 'react-hook-form'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import { useBootstrap } from '../../app/BootstrapProvider'
import { FormPasswordField, FormTextField } from '../../components/form'
import { flipInRtl } from '../../components/rtl'
import AuthHeading from './AuthHeading'

const DemoAccounts = import.meta.env.VITE_DEMO === '1' ? lazy(() => import('../../demo/DemoAccounts')) : null

export default function LoginPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const { data: bootstrap } = useBootstrap()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState(null)
  const { control, handleSubmit, setError, formState } = useForm({ defaultValues: { email: '', password: '', remember: true } })

  const onSubmit = async (values) => {
    setFormError(null)
    try {
      const user = await login(values)
      navigate(location.state?.from || landingPathFor(user), { replace: true })
    } catch (err) {
      const errs = err?.errors || {}
      Object.entries(errs).forEach(([k, v]) => setError(k, { type: 'server', message: Array.isArray(v) ? v[0] : String(v) }))
      if (!Object.keys(errs).length || err.status !== 422) setFormError(err?.message || t('errors.generic'))
    }
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
      <AuthHeading eyebrow={t('auth.login.eyebrow')} title={t('auth.login.title')} subtitle={t('auth.login.subtitle')} />
      {DemoAccounts && (
        <Suspense fallback={null}>
          <DemoAccounts onPick={onSubmit} disabled={formState.isSubmitting} />
        </Suspense>
      )}
      {formError && (
        <Alert severity="error" sx={{ mb: 2.5 }} role="alert">
          {formError}
        </Alert>
      )}
      <Stack spacing={2.25}>
        <FormTextField
          name="email"
          control={control}
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          autoFocus
          required
          rules={{ pattern: { value: /^\S+@\S+\.\S+$/, message: t('form.invalidEmail') } }}
          slotProps={{ htmlInput: { dir: 'ltr' } }}
        />
        <FormPasswordField name="password" control={control} label={t('auth.password')} autoComplete="current-password" required />
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Controller
            name="remember"
            control={control}
            render={({ field }) => <FormControlLabel control={<Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} size="small" />} label={<Typography variant="body2">{t('auth.rememberMe')}</Typography>} />}
          />
          <Link component={RouterLink} to="/forgot-password" variant="body2">
            {t('auth.forgotPassword')}
          </Link>
        </Stack>
        <Button
          type="submit"
          size="large"
          variant="contained"
          fullWidth
          disabled={formState.isSubmitting}
          endIcon={formState.isSubmitting ? <CircularProgress size={18} color="inherit" /> : <ArrowForwardRoundedIcon sx={flipInRtl} />}
        >
          {t('auth.signIn')}
        </Button>
      </Stack>
      {bootstrap?.registration_enabled && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          {t('auth.noAccount')}{' '}
          <Link component={RouterLink} to="/register">
            {t('auth.createAccount')}
          </Link>
        </Typography>
      )}
    </Box>
  )
}
