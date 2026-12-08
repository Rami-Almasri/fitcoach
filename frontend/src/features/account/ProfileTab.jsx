import { useEffect } from 'react'
import { Box, Stack } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { authApi } from '../../api/auth'
import { useAuth } from '../../app/AuthProvider'
import { useToast } from '../../app/ToastProvider'
import SectionCard from '../../components/display/SectionCard'
import { FormActions, FormImageUpload, FormSection, FormTextField, useServerErrors, useUnsavedChangesGuard } from '../../components/form'

const toDefaults = (user) => ({
  first_name: user?.first_name || '',
  last_name: user?.last_name || '',
  email: user?.email || '',
  phone: user?.phone || '',
  timezone: user?.timezone || '',
  avatar: user?.avatar_url || null,
})

export default function ProfileTab() {
  const { t } = useTranslation()
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const { control, handleSubmit, setError, reset, formState } = useForm({ defaultValues: toDefaults(user) })
  const handleErrors = useServerErrors(setError)
  useUnsavedChangesGuard(formState.isDirty)

  useEffect(() => reset(toDefaults(user)), [user, reset])

  const mutation = useMutation({
    mutationFn: (values) => {
      const { avatar, ...rest } = values
      delete rest.email
      const payload = { ...rest, timezone: rest.timezone || null, phone: rest.phone || null }
      if (avatar instanceof File) payload.avatar = avatar
      return authApi.updateProfile(payload)
    },
    onSuccess: (updated) => {
      updateUser(updated && typeof updated === 'object' ? updated : {})
      toast.success(t('account.profileSaved'))
    },
    onError: handleErrors,
  })

  return (
    <SectionCard>
      <Box component="form" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <FormSection title={t('account.photo')} description={t('account.photoHint')}>
          <FormImageUpload name="avatar" control={control} shape="circle" maxSize={2 * 1024 * 1024} accept="image/png,image/jpeg,image/webp" />
        </FormSection>
        <FormSection title={t('account.personal')} description={t('account.personalHint')}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormTextField name="first_name" control={control} label={t('account.firstName')} required autoComplete="given-name" />
            <FormTextField name="last_name" control={control} label={t('account.lastName')} required autoComplete="family-name" />
          </Stack>
          <FormTextField name="email" control={control} label={t('auth.email')} type="email" disabled helperText={t('account.emailHint')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
          <FormTextField name="phone" control={control} label={t('account.phone')} type="tel" autoComplete="tel" slotProps={{ htmlInput: { dir: 'ltr' } }} />
          <FormTextField name="timezone" control={control} label={t('account.timezone')} placeholder="Africa/Cairo" helperText={t('account.timezoneHint')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
        </FormSection>
        <FormActions loading={mutation.isPending} disabled={!formState.isDirty} onCancel={formState.isDirty ? () => reset(toDefaults(user)) : undefined} />
      </Box>
    </SectionCard>
  )
}
