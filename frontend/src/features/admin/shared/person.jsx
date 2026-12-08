import { Box, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDynamicField, FormPasswordField, FormSelect, FormSwitch, FormTextField } from '../../../components/form'
import { FormAutocomplete, useTimezones } from './fields'
import { customFieldsApi, lookupsApi } from '../api'
import { SUPPORTED_LANGUAGES } from '../../../i18n'

/** Account block shared by coach & player forms. */
export function AccountFields({ control, creating, sendInvite }) {
  const { t } = useTranslation()
  const timezones = useTimezones()
  const langs = useQuery({ queryKey: ['lookups', 'languages'], queryFn: () => lookupsApi.get('languages'), staleTime: 10 * 60 * 1000 })
  const langOptions = langs.data?.languages?.length
    ? langs.data.languages.map((l) => ({ value: l.code, label: l.native_name || l.name }))
    : SUPPORTED_LANGUAGES.map((l) => ({ value: l.code, label: l.nativeName }))
  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <FormTextField control={control} name="first_name" label={t('account.firstName')} required />
        <FormTextField control={control} name="last_name" label={t('account.lastName')} />
        <FormTextField control={control} name="email" type="email" label={t('auth.email')} required rules={{ pattern: { value: /^\S+@\S+\.\S+$/, message: t('form.invalidEmail') } }} />
        <FormTextField control={control} name="phone" label={t('account.phone')} />
        <FormSelect control={control} name="locale" label={t('language.label')} options={langOptions} allowEmpty />
        <FormAutocomplete control={control} name="timezone" label={t('account.timezone')} options={timezones} />
      </Box>
      {creating && (
        <>
          <FormSwitch control={control} name="send_invite" label={t('admin.common.sendInvite')} description={t('admin.common.sendInviteHint')} />
          {!sendInvite && <FormPasswordField control={control} name="password" label={t('auth.password')} showStrength helperText={t('admin.common.passwordOptional')} />}
        </>
      )}
    </Stack>
  )
}

/** Loads backend custom-field definitions for an entity and renders them. */
export function useCustomFieldDefinitions(entity, enabled = true) {
  return useQuery({ queryKey: ['admin', 'custom-fields', 'definitions', entity], queryFn: () => customFieldsApi.definitions(entity), staleTime: 60 * 1000, enabled })
}

export const toDynamicDefinition = (d) => ({ key: d.key, type: d.type, label: d.label, options: d.options, required: d.is_required, help: d.help_text })

export function CustomFieldsBlock({ control, definitions }) {
  const { t } = useTranslation()
  if (!definitions?.length) return <Typography variant="body2" color="text.secondary">{t('admin.customFields.noneDefined')}</Typography>
  return (
    <Stack spacing={2}>
      {definitions.map((d) => <FormDynamicField key={d.key} control={control} namePrefix="custom_fields" definition={toDynamicDefinition(d)} />)}
    </Stack>
  )
}

/** Initial custom-field values (null → '' / [] / false by type). */
export function customDefaults(definitions = [], values = {}) {
  const out = {}
  definitions.forEach((d) => {
    const v = values?.[d.key]
    out[d.key] = v ?? (d.type === 'multiselect' ? [] : d.type === 'boolean' ? false : d.type === 'number' ? null : '')
  })
  return out
}
