import { Box } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { useToast } from '../../app/ToastProvider'
import SectionCard from '../../components/display/SectionCard'
import { FormActions, FormPasswordField, FormSection, useServerErrors } from '../../components/form'

const EMPTY = { current_password: '', password: '', password_confirmation: '' }

export default function SecurityTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const { control, handleSubmit, setError, reset, getValues } = useForm({ defaultValues: EMPTY })
  const handleErrors = useServerErrors(setError)
  const mutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      reset(EMPTY)
      toast.success(t('account.passwordChanged'))
    },
    onError: handleErrors,
  })
  return (
    <SectionCard>
      <Box component="form" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <FormSection title={t('account.changePassword')} description={t('account.changePasswordHint')} divider={false}>
          <FormPasswordField name="current_password" control={control} label={t('account.currentPassword')} autoComplete="current-password" required />
          <FormPasswordField name="password" control={control} label={t('auth.newPassword')} autoComplete="new-password" required showStrength rules={{ minLength: { value: 8, message: t('form.minLength', { count: 8 }) } }} />
          <FormPasswordField name="password_confirmation" control={control} label={t('auth.confirmPassword')} autoComplete="new-password" required rules={{ validate: (v) => v === getValues('password') || t('form.passwordMismatch') }} />
        </FormSection>
        <FormActions loading={mutation.isPending} submitLabel={t('account.updatePassword')} />
      </Box>
    </SectionCard>
  )
}
