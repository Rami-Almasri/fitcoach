import { useMemo } from 'react'
import { Box, Card, Grid2 as Grid, IconButton, Stack, Tooltip } from '@mui/material'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import {
  FormActions, FormAsyncSelect, FormDatePicker, FormImageUpload, FormNumberField, FormSection, FormSelect, FormTextField, useServerErrors, useUnsavedChangesGuard,
} from '../../../components/form'
import Button from '@mui/material/Button'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import { AdminPageHeader } from '../shared/ui'
import { FormTagsInput } from '../shared/fields'
import { AccountFields, CustomFieldsBlock, customDefaults, useCustomFieldDefinitions } from '../shared/person'
import { GENDERS, PLAYER_STATUSES, VISIBILITIES, statusOptions } from '../shared/constants'
import { coachOption, fetchCoaches } from './AssignCoachDialog'
import usePlayerPortal, { usePlayerLookups, useUnits } from './usePlayerPortal'

function PreferencesEditor({ control }) {
  const { t } = useTranslation()
  const { fields, append, remove } = useFieldArray({ control, name: 'preferences_list' })
  return (
    <Stack spacing={1.25}>
      {fields.map((f, i) => (
        <Stack key={f.id} direction="row" spacing={1} alignItems="flex-start">
          <FormTextField control={control} name={`preferences_list.${i}.key`} label={t('admin.players.prefKey')} size="small" sx={{ flex: 1 }} />
          <FormTextField control={control} name={`preferences_list.${i}.value`} label={t('admin.players.prefValue')} size="small" sx={{ flex: 2 }} />
          <Tooltip title={t('common.remove')}>
            <IconButton onClick={() => remove(i)} aria-label={t('common.remove')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
          </Tooltip>
        </Stack>
      ))}
      <Box>
        <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => append({ key: '', value: '' })}>{t('admin.players.addPreference')}</Button>
      </Box>
    </Stack>
  )
}

function PlayerForm({ player, definitions }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { portal, api, base } = usePlayerPortal()
  const lookups = usePlayerLookups()
  const units = useUnits()
  const canAssign = useCan('players.assign_coach') && portal === 'admin'
  const creating = !player

  const defaultValues = useMemo(() => {
    const prefs = player?.preferences && typeof player.preferences === 'object' ? Object.entries(player.preferences).map(([key, value]) => ({ key, value: typeof value === 'object' ? JSON.stringify(value) : String(value ?? '') })) : []
    return {
      first_name: player?.first_name || '', last_name: player?.last_name || '', email: player?.email || '', phone: player?.phone || '',
      locale: player?.locale || '', timezone: player?.timezone || null, password: '', send_invite: true, avatar: player?.avatar_url || null,
      gender: player?.gender || '', date_of_birth: player?.date_of_birth || null, start_date: player?.start_date || (creating ? new Date().toISOString().slice(0, 10) : null),
      status: player?.status || 'active', profile_visibility: player?.profile_visibility || 'coach',
      height: units.heightIn(player?.height_cm), weight: units.weightIn(player?.weight_kg),
      coach_id: player?.coach_id ?? null, experience_level_id: player?.experience_level_id ?? '', primary_goal_id: player?.primary_goal_id ?? '',
      tags: player?.tags || [], emergency_contact_name: player?.emergency_contact?.name || '', emergency_contact_phone: player?.emergency_contact?.phone || '',
      notes: player?.notes || '', preferences_list: prefs,
      custom_fields: customDefaults(definitions, player?.custom_fields),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, definitions])

  const { control, handleSubmit, setError, formState } = useForm({ defaultValues })
  const onErr = useServerErrors(setError, { fieldMap: { height_cm: 'height', weight_kg: 'weight' } })
  const sendInvite = useWatch({ control, name: 'send_invite' })

  const m = useMutation({
    mutationFn: async (v) => {
      const { avatar, password, send_invite, height, weight, preferences_list, coach_id, ...rest } = v
      const preferences = {}
      preferences_list.filter((p) => p.key).forEach((p) => (preferences[p.key.trim()] = p.value))
      const payload = {
        ...rest,
        locale: v.locale || null,
        gender: v.gender || null,
        experience_level_id: v.experience_level_id || null,
        primary_goal_id: v.primary_goal_id || null,
        height_cm: units.heightOut(height),
        weight_kg: units.weightOut(weight),
        preferences,
      }
      if (canAssign) payload.coach_id = coach_id || null
      if (creating) {
        payload.send_invite = send_invite
        if (!send_invite && password) payload.password = password
      }
      const saved = creating ? await api.create(payload) : await api.update(player.id, payload)
      if (avatar instanceof File) await api.action(saved.id, 'avatar', { file: avatar })
      return saved
    },
    onError: onErr,
    onSuccess: (saved) => {
      toast.success(creating ? t('admin.players.created') : t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: [portal, 'players'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      setTimeout(() => navigate(`${base}/${saved.id}`), 0)
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !m.isSuccess && !m.isPending)

  const lk = lookups.data || {}
  return (
    <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
      <Card sx={{ p: { xs: 2, md: 3.5 } }}>
        <FormSection title={t('admin.coaches.sections.account')} description={t('admin.players.accountHint')}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <FormImageUpload control={control} name="avatar" label={t('account.photo')} aspect="1 / 1" shape="circle" />
            </Grid>
            <Grid size={{ xs: 12, sm: 9 }}>
              <AccountFields control={control} creating={creating} sendInvite={sendInvite} />
            </Grid>
          </Grid>
        </FormSection>
        <FormSection title={t('admin.players.sections.personal')} description={t('admin.players.sections.personalHint')}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <FormSelect control={control} name="gender" label={t('admin.players.gender')} allowEmpty options={GENDERS.map((g) => ({ value: g, label: t(`admin.genders.${g}`) }))} />
            <FormDatePicker control={control} name="date_of_birth" label={t('admin.players.dob')} disableFuture />
            <FormDatePicker control={control} name="start_date" label={t('admin.players.startDate')} />
            <FormSelect control={control} name="status" label={t('common.status')} options={statusOptions(t, PLAYER_STATUSES)} />
            <FormSelect control={control} name="profile_visibility" label={t('admin.players.visibility')} options={VISIBILITIES.map((x) => ({ value: x, label: t(`admin.visibility.${x}`) }))} />
          </Box>
        </FormSection>
        <FormSection title={t('admin.players.sections.body')} description={t('admin.players.sections.bodyHint', { weight: units.weight, height: units.height })}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <FormNumberField control={control} name="height" label={t('admin.players.height')} unit={units.height} min={units.height === 'in' ? 20 : 50} max={units.height === 'in' ? 102 : 260} />
            <FormNumberField control={control} name="weight" label={t('admin.players.weight')} unit={units.weight} min={units.weight === 'lb' ? 44 : 20} max={units.weight === 'lb' ? 880 : 400} />
          </Box>
        </FormSection>
        <FormSection title={t('admin.players.sections.coaching')} description={t('admin.players.sections.coachingHint')}>
          {canAssign && (
            <FormAsyncSelect
              control={control}
              name="coach_id"
              valueAsId
              label={t('admin.players.coach')}
              fetcher={fetchCoaches}
              mapOption={coachOption}
              queryKey={['admin', 'coaches', 'options']}
              initialOptions={player?.coach ? [{ value: player.coach.id, label: player.coach.name }] : []}
              helperText={t('admin.players.coachHint')}
            />
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <FormSelect control={control} name="experience_level_id" label={t('admin.players.level')} allowEmpty options={(lk.experience_levels || []).map((l) => ({ value: l.id, label: l.name }))} />
            <FormSelect control={control} name="primary_goal_id" label={t('admin.players.goal')} allowEmpty options={(lk.training_goals || []).map((g) => ({ value: g.id, label: g.name }))} />
          </Box>
          <FormTagsInput control={control} name="tags" label={t('admin.players.tags')} helperText={t('admin.players.tagsHint')} />
        </FormSection>
        <FormSection title={t('admin.players.sections.emergency')}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <FormTextField control={control} name="emergency_contact_name" label={t('common.name')} />
            <FormTextField control={control} name="emergency_contact_phone" label={t('account.phone')} />
          </Box>
        </FormSection>
        <FormSection title={t('admin.players.sections.preferences')} description={t('admin.players.sections.preferencesHint')}>
          <PreferencesEditor control={control} />
          <FormTextField control={control} name="notes" label={t('admin.players.notes')} multiline minRows={3} helperText={t('admin.players.notesHint')} />
        </FormSection>
        {definitions.length > 0 && (
          <FormSection title={t('admin.customFields.sectionTitle')} description={t('admin.customFields.sectionHint')}>
            <CustomFieldsBlock control={control} definitions={definitions} />
          </FormSection>
        )}
        <FormActions loading={m.isPending} onCancel={() => navigate(-1)} submitLabel={creating ? t('admin.players.create') : t('common.save')} />
      </Card>
    </form>
  )
}

export default function PlayerFormPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const { portal, api } = usePlayerPortal()
  const q = useQuery({ queryKey: [portal, 'players', 'detail', id], queryFn: () => api.get(id), enabled: Boolean(id) })
  // Definitions live under /admin; coaches without admin access simply get no custom fields.
  const canDefs = useCan('portal.admin')
  const defs = useCustomFieldDefinitions('player', canDefs)
  const lookups = usePlayerLookups()
  const loading = (id && q.isLoading) || defs.isLoading || lookups.isLoading
  const error = (id && q.error) || (portal === 'admin' ? defs.error : null)
  return (
    <Box>
      <AdminPageHeader switcher={portal === 'admin'} title={id ? t('admin.players.editTitle', { name: q.data?.name || '' }) : t('admin.players.new')} subtitle={id ? undefined : t('admin.players.newSubtitle')} />
      {loading && <DetailSkeleton />}
      {!loading && error && <ErrorState error={error} onRetry={() => { q.refetch(); defs.refetch() }} />}
      {!loading && !error && <PlayerForm key={q.data?.updated_at || 'new'} player={id ? q.data : null} definitions={defs.data || []} />}
    </Box>
  )
}
