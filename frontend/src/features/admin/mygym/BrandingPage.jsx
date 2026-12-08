import { useMemo } from 'react'
import { Box, Grid2 as Grid, Stack, ToggleButton, ToggleButtonGroup, Typography, alpha, useTheme } from '@mui/material'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { FormActions, FormColorPicker, FormImageUpload, FormTextField, useServerErrors, useUnsavedChangesGuard } from '../../../components/form'
import BrandPreview from '../shared/BrandPreview'
import { AdminPageHeader } from '../shared/ui'
import { compactMap } from '../shared/constants'
import { myGymApi } from '../api'

/** Curated palettes to start from (presentational presets only). */
const PRESETS = [
  { primary_color: '#C8FF3D', secondary_color: '#7C5CFF', accent_color: '#22D3EE' },
  { primary_color: '#FF6B4A', secondary_color: '#1F2A44', accent_color: '#FFB020' },
  { primary_color: '#2ED47A', secondary_color: '#0EA5E9', accent_color: '#A3E635' },
  { primary_color: '#F43F5E', secondary_color: '#8B5CF6', accent_color: '#F59E0B' },
  { primary_color: '#38BDF8', secondary_color: '#0F172A', accent_color: '#F472B6' },
]

function BrandingForm({ gym }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const { refreshUser } = useAuth()
  const b = gym.branding || {}
  const defaultValues = useMemo(
    () => ({
      app_name: b.app_name || '', primary_color: b.primary_color || '', secondary_color: b.secondary_color || '', accent_color: b.accent_color || '',
      default_theme: b.default_theme || 'system', font_family: b.font_family || '', email_sender_name: b.email_sender_name || '', support_email: b.support_email || '',
      logo: gym.logo_url || null, favicon: gym.favicon_url || null, cover: gym.cover_url || null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gym],
  )
  const { control, handleSubmit, setError, formState, setValue } = useForm({ defaultValues })
  const onErr = useServerErrors(setError, { fieldMap: Object.fromEntries(Object.keys(defaultValues).map((k) => [`branding.${k}`, k])) })
  const values = useWatch({ control })
  const logoPreview = useMemo(() => (values.logo instanceof File ? URL.createObjectURL(values.logo) : values.logo || null), [values.logo])

  const m = useMutation({
    mutationFn: async (v) => {
      const { logo, favicon, cover, ...branding } = v
      const saved = await myGymApi.update({ branding: compactMap(branding) })
      for (const [type, val] of Object.entries({ logo, favicon, cover })) {
        if (val instanceof File) await myGymApi.uploadMedia(null, type, val)
        else if (!val && defaultValues[type]) await myGymApi.deleteMedia(null, type)
      }
      return saved
    },
    onError: onErr,
    onSuccess: () => {
      toast.success(t('admin.branding.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'my-gym'] })
      refreshUser().catch(() => {})
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !m.isSuccess && !m.isPending)

  return (
    <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2.5}>
            <SectionCard icon={<PaletteRoundedIcon fontSize="small" />} title={t('admin.branding.colors')} subtitle={t('admin.branding.colorsHint')}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="eyebrow" color="text.secondary">{t('admin.branding.presets')}</Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                    {PRESETS.map((p, i) => (
                      <Box
                        key={i}
                        component="button"
                        type="button"
                        aria-label={`${t('admin.branding.presets')} ${i + 1}`}
                        onClick={() => Object.entries(p).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }))}
                        sx={{ all: 'unset', cursor: 'pointer', display: 'flex', borderRadius: 2, overflow: 'hidden', border: `2px solid ${values.primary_color === p.primary_color ? theme.palette.primary.main : theme.fc.border}`, '&:focus-visible': { boxShadow: theme.fc.focusRing } }}
                      >
                        {Object.values(p).map((c) => <Box key={c} sx={{ width: 18, height: 30, bgcolor: c }} />)}
                      </Box>
                    ))}
                  </Stack>
                </Box>
                <FormColorPicker control={control} name="primary_color" label={t('admin.branding.primary')} helperText={t('admin.branding.primaryHint')} />
                <FormColorPicker control={control} name="secondary_color" label={t('admin.branding.secondary')} />
                <FormColorPicker control={control} name="accent_color" label={t('admin.branding.accent')} />
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{t('admin.branding.defaultTheme')}</Typography>
                  <Controller name="default_theme" control={control} render={({ field }) => (
                    <ToggleButtonGroup exclusive size="small" value={field.value} onChange={(_, v) => v && field.onChange(v)} fullWidth>
                      {['system', 'light', 'dark'].map((mode) => <ToggleButton key={mode} value={mode}>{t(`theme.${mode}`)}</ToggleButton>)}
                    </ToggleButtonGroup>
                  )} />
                </Box>
              </Stack>
            </SectionCard>
            <SectionCard icon={<AutoAwesomeRoundedIcon fontSize="small" />} title={t('admin.branding.identity')}>
              <Stack spacing={2}>
                <FormTextField control={control} name="app_name" label={t('admin.branding.appName')} helperText={t('admin.branding.appNameHint')} />
                <FormTextField control={control} name="font_family" label={t('admin.branding.font')} helperText={t('admin.branding.fontHint')} />
                <FormTextField control={control} name="email_sender_name" label={t('admin.branding.sender')} />
                <FormTextField control={control} name="support_email" type="email" label={t('admin.branding.supportEmail')} />
              </Stack>
            </SectionCard>
            <SectionCard icon={<ImageRoundedIcon fontSize="small" />} title={t('admin.gyms.sections.media')}>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <FormImageUpload control={control} name="logo" label={t('admin.gyms.logo')} aspect="1 / 1" />
                <FormImageUpload control={control} name="favicon" label={t('admin.gyms.favicon')} aspect="1 / 1" />
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <FormImageUpload control={control} name="cover" label={t('admin.gyms.cover')} aspect="16 / 6" />
                </Box>
              </Box>
            </SectionCard>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Box sx={{ position: { lg: 'sticky' }, top: 88 }}>
            <SectionCard variant="glass" title={t('admin.branding.livePreview')} subtitle={t('admin.branding.livePreviewHint')} sx={{ borderColor: alpha(theme.fc.brand.secondary, 0.25) }}>
              <BrandPreview branding={values} logoUrl={logoPreview} modes={['dark', 'light']} />
            </SectionCard>
            <FormActions loading={m.isPending} disabled={!formState.isDirty} />
          </Box>
        </Grid>
      </Grid>
    </form>
  )
}

export default function BrandingPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const platformMode = user?.is_super_admin && !user?.gym
  const q = useQuery({ queryKey: ['admin', 'my-gym'], queryFn: myGymApi.get, enabled: !platformMode, retry: false })
  return (
    <Box>
      <AdminPageHeader title={t('nav.branding')} subtitle={t('admin.branding.subtitle')} />
      {platformMode && (
        <SectionCard variant="sunken">
          <EmptyState icon={<ApartmentRoundedIcon />} title={t('admin.myGym.pickGymTitle')} description={t('admin.myGym.pickGymText')} action={{ label: t('nav.gyms'), to: '/admin/gyms', component: RouterLink }} />
        </SectionCard>
      )}
      {!platformMode && q.isLoading && <DetailSkeleton />}
      {!platformMode && q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.data && <BrandingForm key={q.data.updated_at} gym={q.data} />}
    </Box>
  )
}
