import { useMemo, useState } from 'react'
import { Box, Grid2 as Grid, List, ListItemButton, ListItemIcon, ListItemText, Stack, TextField, alpha, useTheme } from '@mui/material'
import InfoRoundedIcon from '@mui/icons-material/InfoRounded'
import ContactMailRoundedIcon from '@mui/icons-material/ContactMailRounded'
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded'
import ShareRoundedIcon from '@mui/icons-material/ShareRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import SectionCard from '../../../components/display/SectionCard'
import {
  FormActions, FormColorPicker, FormImageUpload, FormPasswordField, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard,
} from '../../../components/form'
import { BusinessHoursEditor, SocialLinksFields } from '../shared/editors'
import { FormAutocomplete, countryName, useCurrencies, useTimezones } from '../shared/fields'
import BrandPreview from '../shared/BrandPreview'
import { GYM_STATUSES, SOCIAL_NETWORKS, cleanTranslatable, compactMap, normalizeHours, serializeHours, statusOptions, translatable } from '../shared/constants'
import { lookupsApi } from '../api'

const MEDIA = ['logo', 'favicon', 'cover']

function defaultsFrom(gym, mode) {
  const b = gym?.branding || {}
  const social = {}
  SOCIAL_NETWORKS.forEach((n) => (social[n] = gym?.social_links?.[n] || ''))
  return {
    name: gym?.name || '',
    slug: gym?.slug || '',
    status: gym?.status || 'active',
    description: translatable(gym, 'description'),
    email: gym?.email || '',
    phone: gym?.phone || '',
    website: gym?.website || '',
    address: gym?.address || '',
    city: gym?.city || '',
    country: gym?.country || '',
    timezone: gym?.timezone || 'UTC',
    currency: gym?.currency || 'USD',
    locale: gym?.locale || 'en',
    social_links: social,
    business_hours: normalizeHours(gym?.business_hours),
    branding: {
      app_name: b.app_name || '',
      primary_color: b.primary_color || '',
      secondary_color: b.secondary_color || '',
      accent_color: b.accent_color || '',
      font_family: b.font_family || '',
      email_sender_name: b.email_sender_name || '',
      support_email: b.support_email || '',
      default_theme: b.default_theme || 'system',
    },
    logo: gym?.logo_url || null,
    favicon: gym?.favicon_url || null,
    cover: gym?.cover_url || null,
    with_owner: false,
    owner: { first_name: '', last_name: '', email: '', phone: '', password: '', send_invite: true },
    _mode: mode,
  }
}

/**
 * Multi-section gym editor shared by platform create/edit and "My gym".
 * @param {{ mode: 'create'|'edit'|'mine', gym?: object, api: object, onSaved?: (gym) => void, onCancel?: () => void }} props
 */
export default function GymEditor({ mode, gym, api, onSaved, onCancel }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const qc = useQueryClient()
  const toast = useToast()
  const canBrand = useCan('branding.manage')
  const platform = mode !== 'mine'
  const showBranding = platform || canBrand
  const timezones = useTimezones()
  const currencies = useCurrencies()
  const languages = useQuery({ queryKey: ['lookups', 'languages'], queryFn: () => lookupsApi.get('languages'), staleTime: 10 * 60 * 1000 })
  const defaultValues = useMemo(() => defaultsFrom(gym, mode), [gym, mode])
  const { control, handleSubmit, setError, formState, reset } = useForm({ defaultValues })
  const onServerError = useServerErrors(setError)
  const [active, setActive] = useState('info')

  const branding = useWatch({ control, name: 'branding' })
  const logo = useWatch({ control, name: 'logo' })
  const withOwner = useWatch({ control, name: 'with_owner' })
  const country = useWatch({ control, name: 'country' })
  const logoPreview = useMemo(() => (typeof logo === 'string' ? logo : logo instanceof File ? URL.createObjectURL(logo) : null), [logo])

  const mutation = useMutation({
    mutationFn: async (v) => {
      const payload = {
        name: v.name,
        description: cleanTranslatable(v.description),
        email: v.email || null,
        phone: v.phone || null,
        website: v.website || null,
        address: v.address || null,
        city: v.city || null,
        country: v.country ? v.country.toUpperCase() : null,
        timezone: v.timezone,
        currency: v.currency,
        locale: v.locale,
        social_links: compactMap(v.social_links),
        business_hours: serializeHours(v.business_hours),
      }
      if (showBranding) {
        const br = compactMap(v.branding)
        payload.branding = br
      }
      if (platform) {
        if (v.slug) payload.slug = v.slug
        payload.status = v.status
      }
      if (mode === 'create' && v.with_owner) {
        payload.owner = { ...compactMap(v.owner), send_invite: Boolean(v.owner.send_invite) }
      }
      const saved = mode === 'create' ? await api.create(payload) : mode === 'mine' ? await api.update(payload) : await api.update(gym.id, payload)
      // Media go through their own endpoints.
      if (showBranding) {
        for (const type of MEDIA) {
          const val = v[type]
          const original = defaultValues[type]
          try {
            if (val instanceof File) await api.uploadMedia(saved.id, type, val)
            else if (!val && original) await api.deleteMedia(saved.id, type)
          } catch (err) {
            toast.error(err)
          }
        }
      }
      return saved
    },
    onError: onServerError,
    onSuccess: (saved) => {
      toast.success(mode === 'create' ? t('admin.gyms.created') : t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'gyms'] })
      qc.invalidateQueries({ queryKey: ['admin', 'my-gym'] })
      reset(undefined, { keepValues: true })
      setTimeout(() => onSaved?.(saved), 0)
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !mutation.isSuccess && !mutation.isPending)

  const sections = [
    { key: 'info', icon: InfoRoundedIcon },
    { key: 'contact', icon: ContactMailRoundedIcon },
    { key: 'localization', icon: LanguageRoundedIcon },
    { key: 'social', icon: ShareRoundedIcon },
    { key: 'hours', icon: ScheduleRoundedIcon },
    ...(showBranding ? [{ key: 'branding', icon: PaletteRoundedIcon }, { key: 'media', icon: ImageRoundedIcon }] : []),
    ...(mode === 'create' ? [{ key: 'owner', icon: PersonAddRoundedIcon }] : []),
  ]
  const jump = (key) => {
    setActive(key)
    document.getElementById(`gym-sec-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const sec = (key) => {
    const s = sections.find((x) => x.key === key)
    const Icon = s.icon
    return { id: `gym-sec-${key}`, title: t(`admin.gyms.sections.${key}`), subtitle: t(`admin.gyms.sections.${key}Hint`), icon: <Icon fontSize="small" />, sx: { scrollMarginTop: 88 } }
  }

  const langOptions = (languages.data?.languages || [{ code: 'en', native_name: 'English' }, { code: 'ar', native_name: 'العربية' }]).map((l) => ({ value: l.code, label: l.native_name || l.name || l.code }))

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ position: 'sticky', top: 88 }}>
            <List dense disablePadding>
              {sections.map((s) => (
                <ListItemButton key={s.key} selected={active === s.key} onClick={() => jump(s.key)} sx={{ borderRadius: 2, mb: 0.5, '&.Mui-selected': { bgcolor: alpha(theme.palette.primary.main, 0.1) } }}>
                  <ListItemIcon sx={{ minWidth: 34, color: active === s.key ? 'primary.main' : 'text.secondary' }}>
                    <s.icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={t(`admin.gyms.sections.${s.key}`)} slotProps={{ primary: { fontWeight: 600, fontSize: '0.875rem' } }} />
                </ListItemButton>
              ))}
            </List>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 9 }}>
          <Stack spacing={2.5}>
            <SectionCard {...sec('info')}>
              <Stack spacing={2.25}>
                <FormTextField control={control} name="name" label={t('common.name')} required rules={{ maxLength: { value: 150, message: t('form.maxLength', { count: 150, defaultValue: '≤ 150' }) } }} />
                {platform && (
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, gap: 2 }}>
                    <FormTextField control={control} name="slug" label={t('admin.gyms.slug')} helperText={t('admin.gyms.slugHint')} rules={{ pattern: { value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: t('admin.gyms.slugInvalid') } }} />
                    <FormSelect control={control} name="status" label={t('common.status')} options={statusOptions(t, GYM_STATUSES)} />
                  </Box>
                )}
                <FormTranslatableField control={control} name="description" label={t('admin.common.description')} multiline rows={3} requiredLocales={[]} />
              </Stack>
            </SectionCard>

            <SectionCard {...sec('contact')}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <FormTextField control={control} name="email" type="email" label={t('auth.email')} />
                <FormTextField control={control} name="phone" label={t('account.phone')} />
                <FormTextField control={control} name="website" label={t('admin.social.website')} placeholder="https://" />
                <FormTextField control={control} name="address" label={t('admin.gyms.address')} />
                <FormTextField control={control} name="city" label={t('admin.gyms.city')} />
                <Controller
                  name="country"
                  control={control}
                  rules={{ pattern: { value: /^[A-Za-z]{2}$/, message: t('admin.gyms.countryInvalid') } }}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value.toUpperCase().slice(0, 2))}
                      label={t('admin.gyms.country')}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message || countryName(country, i18n.language) || t('admin.gyms.countryHint')}
                    />
                  )}
                />
              </Box>
            </SectionCard>

            <SectionCard {...sec('localization')}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
                <FormAutocomplete control={control} name="timezone" label={t('account.timezone')} options={timezones} required />
                <FormAutocomplete control={control} name="currency" label={t('admin.gyms.currency')} options={currencies} required />
                <FormSelect control={control} name="locale" label={t('admin.gyms.locale')} options={langOptions} />
              </Box>
            </SectionCard>

            <SectionCard {...sec('social')}>
              <SocialLinksFields control={control} />
            </SectionCard>

            <SectionCard {...sec('hours')}>
              <BusinessHoursEditor control={control} name="business_hours" />
            </SectionCard>

            {showBranding && (
              <SectionCard {...sec('branding')}>
                <Grid container spacing={2.5}>
                  <Grid size={{ xs: 12, lg: 5 }}>
                    <Stack spacing={2}>
                      <FormTextField control={control} name="branding.app_name" label={t('admin.branding.appName')} />
                      <FormColorPicker control={control} name="branding.primary_color" label={t('admin.branding.primary')} />
                      <FormColorPicker control={control} name="branding.secondary_color" label={t('admin.branding.secondary')} />
                      <FormColorPicker control={control} name="branding.accent_color" label={t('admin.branding.accent')} />
                      <FormSelect control={control} name="branding.default_theme" label={t('admin.branding.defaultTheme')} options={['system', 'light', 'dark'].map((m) => ({ value: m, label: t(`theme.${m}`) }))} />
                      <FormTextField control={control} name="branding.font_family" label={t('admin.branding.font')} helperText={t('admin.branding.fontHint')} />
                      <FormTextField control={control} name="branding.email_sender_name" label={t('admin.branding.sender')} />
                      <FormTextField control={control} name="branding.support_email" type="email" label={t('admin.branding.supportEmail')} />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, lg: 7 }}>
                    <BrandPreview branding={branding} logoUrl={logoPreview} modes={['dark', 'light']} />
                  </Grid>
                </Grid>
              </SectionCard>
            )}

            {showBranding && (
              <SectionCard {...sec('media')}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 2fr' }, gap: 2 }}>
                  <FormImageUpload control={control} name="logo" label={t('admin.gyms.logo')} aspect="1 / 1" />
                  <FormImageUpload control={control} name="favicon" label={t('admin.gyms.favicon')} aspect="1 / 1" />
                  <FormImageUpload control={control} name="cover" label={t('admin.gyms.cover')} aspect="16 / 7" />
                </Box>
              </SectionCard>
            )}

            {mode === 'create' && (
              <SectionCard {...sec('owner')}>
                <Stack spacing={2}>
                  <FormSwitch control={control} name="with_owner" label={t('admin.gyms.withOwner')} description={t('admin.gyms.withOwnerHint')} />
                  {withOwner && (
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                      <FormTextField control={control} name="owner.first_name" label={t('account.firstName')} required />
                      <FormTextField control={control} name="owner.last_name" label={t('account.lastName')} />
                      <FormTextField control={control} name="owner.email" type="email" label={t('auth.email')} required />
                      <FormTextField control={control} name="owner.phone" label={t('account.phone')} />
                      <FormPasswordField control={control} name="owner.password" label={t('auth.password')} helperText={t('admin.common.passwordOptional')} />
                      <FormSwitch control={control} name="owner.send_invite" label={t('admin.common.sendInvite')} description={t('admin.common.sendInviteHint')} />
                    </Box>
                  )}
                </Stack>
              </SectionCard>
            )}
            <FormActions sticky loading={mutation.isPending} onCancel={onCancel} submitLabel={mode === 'create' ? t('admin.gyms.create') : t('common.save')} />
          </Stack>
        </Grid>
      </Grid>
    </form>
  )
}

