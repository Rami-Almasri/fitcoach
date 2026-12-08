import { useMemo } from 'react'
import { Box, Card, Grid2 as Grid, Stack } from '@mui/material'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import {
  FormActions, FormDatePicker, FormImageUpload, FormNumberField, FormRepeater, FormSection, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard,
} from '../../../components/form'
import { AdminPageHeader } from '../shared/ui'
import { AvailabilityEditor, SocialLinksFields } from '../shared/editors'
import { AccountFields, CustomFieldsBlock, customDefaults, useCustomFieldDefinitions } from '../shared/person'
import { COACH_STATUSES, SOCIAL_NETWORKS, cleanTranslatable, compactMap, statusOptions, translatable } from '../shared/constants'
import { coachesApi, rolesApi } from '../api'

function CoachForm({ coach, definitions }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const creating = !coach
  const canRoles = useCan('roles.manage')
  const roles = useQuery({ queryKey: ['admin', 'roles', 'options'], queryFn: () => rolesApi.list({ per_page: 100 }), enabled: canRoles })

  const defaultValues = useMemo(() => {
    const social = {}
    SOCIAL_NETWORKS.forEach((n) => (social[n] = coach?.social_links?.[n] || ''))
    return {
      first_name: coach?.first_name || '', last_name: coach?.last_name || '', email: coach?.email || '', phone: coach?.phone || '',
      locale: coach?.locale || '', timezone: coach?.timezone || null, password: '', send_invite: true,
      avatar: coach?.avatar_url || null,
      role_id: coach?.roles?.[0]?.id ?? '',
      bio: translatable(coach, 'bio'), specialization: translatable(coach, 'specialization'),
      certifications: (coach?.certifications || []).map((c) => ({ name: c.name || '', issuer: c.issuer || '', year: c.year ?? null })),
      years_experience: coach?.years_experience ?? null, hire_date: coach?.hire_date || null,
      status: coach?.status || 'active', is_public: coach?.is_public ?? true, accepts_new_clients: coach?.accepts_new_clients ?? true, max_clients: coach?.max_clients ?? null,
      social_links: social, availability: coach?.availability && !Array.isArray(coach.availability) ? coach.availability : {},
      custom_fields: customDefaults(definitions, coach?.custom_fields),
    }
  }, [coach, definitions])

  const { control, handleSubmit, setError, formState } = useForm({ defaultValues })
  const onErr = useServerErrors(setError)
  const sendInvite = useWatch({ control, name: 'send_invite' })

  const m = useMutation({
    mutationFn: async (v) => {
      const { avatar, password, send_invite, role_id, ...rest } = v
      const payload = {
        ...rest,
        locale: v.locale || null,
        bio: cleanTranslatable(v.bio),
        specialization: cleanTranslatable(v.specialization),
        social_links: compactMap(v.social_links),
        certifications: v.certifications.filter((c) => c.name).map((c) => ({ name: c.name, issuer: c.issuer || null, year: c.year || null })),
      }
      if (canRoles && role_id !== '') payload.role_id = role_id || null
      if (creating) {
        payload.send_invite = send_invite
        if (!send_invite && password) payload.password = password
      }
      const saved = creating ? await coachesApi.create(payload) : await coachesApi.update(coach.id, payload)
      if (avatar instanceof File) await coachesApi.action(saved.id, 'avatar', { file: avatar })
      return saved
    },
    onError: onErr,
    onSuccess: (saved) => {
      toast.success(creating ? t('admin.coaches.created') : t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'coaches'] })
      setTimeout(() => navigate(`/admin/coaches/${saved.id}`), 0)
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !m.isSuccess && !m.isPending)

  return (
    <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
      <Card sx={{ p: { xs: 2, md: 3.5 } }}>
        <FormSection title={t('admin.coaches.sections.account')} description={t('admin.coaches.sections.accountHint')}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <FormImageUpload control={control} name="avatar" label={t('account.photo')} aspect="1 / 1" shape="circle" />
            </Grid>
            <Grid size={{ xs: 12, sm: 9 }}>
              <AccountFields control={control} creating={creating} sendInvite={sendInvite} />
            </Grid>
          </Grid>
          {canRoles && roles.data && (
            <FormSelect control={control} name="role_id" label={t('admin.coaches.role')} allowEmpty emptyLabel={t('admin.coaches.defaultRole')} options={(roles.data?.data || []).map((r) => ({ value: r.id, label: r.name }))} helperText={t('admin.coaches.roleHint')} />
          )}
        </FormSection>
        <FormSection title={t('admin.coaches.sections.profile')} description={t('admin.coaches.sections.profileHint')}>
          <FormTranslatableField control={control} name="specialization" label={t('admin.coaches.specialization')} requiredLocales={[]} />
          <FormTranslatableField control={control} name="bio" label={t('admin.coaches.bio')} multiline rows={4} requiredLocales={[]} />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
            <FormNumberField control={control} name="years_experience" label={t('admin.coaches.yearsExperience')} min={0} max={80} step={1} />
            <FormDatePicker control={control} name="hire_date" label={t('admin.coaches.hireDate')} />
            <FormSelect control={control} name="status" label={t('common.status')} options={statusOptions(t, COACH_STATUSES)} />
          </Box>
        </FormSection>
        <FormSection title={t('admin.coaches.sections.clients')} description={t('admin.coaches.sections.clientsHint')}>
          <FormNumberField control={control} name="max_clients" label={t('admin.coaches.maxClients')} min={1} step={1} helperText={t('admin.coaches.maxClientsHint')} />
          <FormSwitch control={control} name="accepts_new_clients" label={t('admin.coaches.acceptsNew')} description={t('admin.coaches.acceptsNewHint')} />
          <FormSwitch control={control} name="is_public" label={t('admin.coaches.public')} description={t('admin.coaches.publicTip')} />
        </FormSection>
        <FormSection title={t('admin.coaches.sections.certifications')} description={t('admin.coaches.sections.certificationsHint')}>
          <FormRepeater
            control={control}
            name="certifications"
            max={30}
            addLabel={t('admin.coaches.addCertification')}
            defaultItem={{ name: '', issuer: '', year: null }}
            emptyText={t('admin.coaches.noCertifications')}
            renderItem={({ name }) => (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 2fr 1fr' }, gap: 1.5 }}>
                <FormTextField control={control} name={`${name}.name`} label={t('common.name')} required size="small" />
                <FormTextField control={control} name={`${name}.issuer`} label={t('admin.coaches.issuer')} size="small" />
                <FormNumberField control={control} name={`${name}.year`} label={t('admin.coaches.year')} min={1950} max={new Date().getFullYear()} step={1} size="small" />
              </Box>
            )}
          />
        </FormSection>
        <FormSection title={t('admin.coaches.sections.availability')} description={t('admin.coaches.sections.availabilityHint')}>
          <AvailabilityEditor control={control} name="availability" />
        </FormSection>
        <FormSection title={t('admin.gyms.sections.social')}>
          <SocialLinksFields control={control} networks={['instagram', 'tiktok', 'youtube', 'x', 'linkedin', 'website']} />
        </FormSection>
        {definitions.length > 0 && (
          <FormSection title={t('admin.customFields.sectionTitle')} description={t('admin.customFields.sectionHint')}>
            <CustomFieldsBlock control={control} definitions={definitions} />
          </FormSection>
        )}
        <FormActions loading={m.isPending} onCancel={() => navigate(-1)} submitLabel={creating ? t('admin.coaches.create') : t('common.save')} />
      </Card>
    </form>
  )
}

export default function CoachFormPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['admin', 'coaches', 'detail', id], queryFn: () => coachesApi.get(id), enabled: Boolean(id) })
  const defs = useCustomFieldDefinitions('coach')
  const loading = (id && q.isLoading) || defs.isLoading
  const error = (id && q.error) || defs.error
  return (
    <Box>
      <AdminPageHeader title={id ? t('admin.coaches.editTitle', { name: q.data?.name || '' }) : t('admin.coaches.new')} subtitle={id ? undefined : t('admin.coaches.newSubtitle')} />
      {loading && <DetailSkeleton />}
      {!loading && error && <ErrorState error={error} onRetry={() => { q.refetch(); defs.refetch() }} />}
      {!loading && !error && (
        <Stack>
          <CoachForm key={q.data?.updated_at || 'new'} coach={id ? q.data : null} definitions={defs.data || []} />
        </Stack>
      )}
    </Box>
  )
}
