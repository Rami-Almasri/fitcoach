import { useEffect, useMemo } from 'react'
import { Alert, Box, Card, Chip, Grid2 as Grid, Link, Stack, Switch, Typography, alpha, useTheme } from '@mui/material'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ErrorState, PageHeader } from '../../../components'
import { FormActions, FormImageUpload, FormSection, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import { adminExercisesApi } from '../lib/api'
import { CategoryIcon, TrackingIcon } from '../components/meta'
import { DetailPageSkeleton } from '../pages/ExerciseDetailPage'
import MusclePicker from './form/MusclePicker'
import MediaManager from './form/MediaManager'
import RelationsEditor from './form/RelationsEditor'
import { embedUrlFor } from './form/videoEmbed'
import { tr, useAdminKey, useFacets } from './shared'

const TEXTS = ['instructions', 'setup_instructions', 'execution_instructions', 'breathing_instructions', 'common_mistakes', 'safety_notes']
const TEXT_LABEL = { instructions: 'instructions', setup_instructions: 'setup', execution_instructions: 'execution', breathing_instructions: 'breathing', common_mistakes: 'mistakes', safety_notes: 'safety' }
const SECTIONS = ['basics', 'classification', 'muscles', 'equipment', 'categories', 'instructions', 'media', 'relations', 'seo']
const empty = () => ({ en: '', ar: '' })

function defaultsFrom(ex) {
  const base = {
    name: empty(), description: empty(), slug: '', difficulty: 'beginner', tracking_type: 'weight_reps', mechanic: '', laterality: 'bilateral', force: '',
    movement_pattern_id: '', status: 'draft', allow_substitution: true, video_url: '', thumbnail: null, muscles: [], equipment: [], category_ids: [], relations: [],
    seo_title: empty(), seo_description: empty(),
  }
  TEXTS.forEach((f) => (base[f] = empty()))
  if (!ex) return base
  const related = {}
  ;[['alternatives', 'alternative'], ['progressions', 'progression'], ['regressions', 'regression']].forEach(([k, type]) => (ex[k] || []).forEach((r) => (related[`${type}-${r.id}`] = r)))
  return {
    ...base,
    name: tr(ex, 'name'),
    description: tr(ex, 'description'),
    slug: ex.slug || '',
    difficulty: ex.difficulty || 'beginner',
    tracking_type: ex.tracking_type,
    mechanic: ex.mechanic || '',
    laterality: ex.laterality || 'bilateral',
    force: ex.force || '',
    movement_pattern_id: ex.movement_pattern?.id ?? '',
    status: ex.status,
    allow_substitution: Boolean(ex.allow_substitution),
    video_url: ex.video_url || '',
    thumbnail: ex.thumbnail_url || null,
    muscles: (ex.muscles || []).map((m) => ({ id: m.id, role: m.role, activation: m.activation ?? 50 })),
    equipment: (ex.equipment || []).map((e) => ({ id: e.id, is_optional: Boolean(e.is_optional) })),
    category_ids: (ex.categories || []).map((c) => c.id),
    relations: (ex.relations || []).map((r) => {
      const info = related[`${r.type}-${r.related_exercise_id}`] || {}
      return { ...r, notes: r.notes || {}, name: info.name || `#${r.related_exercise_id}`, thumbnail_url: info.thumbnail_url, difficulty: info.difficulty, tracking_type: info.tracking_type }
    }),
    seo_title: tr(ex, 'seo_title'),
    seo_description: tr(ex, 'seo_description'),
    ...Object.fromEntries(TEXTS.map((f) => [f, tr(ex, f)])),
  }
}

function toPayload(v, original) {
  const counters = {}
  const payload = {
    name: v.name,
    description: v.description,
    slug: v.slug || null,
    difficulty: v.difficulty,
    tracking_type: v.tracking_type,
    mechanic: v.mechanic || null,
    laterality: v.laterality,
    force: v.force || null,
    movement_pattern_id: v.movement_pattern_id || null,
    status: v.status,
    allow_substitution: v.allow_substitution,
    video_url: v.video_url || null,
    muscles: v.muscles.map((m) => ({ id: m.id, role: m.role, activation: m.activation })),
    equipment: v.equipment,
    category_ids: v.category_ids,
    relations: v.relations.map((r) => {
      counters[r.type] = (counters[r.type] ?? -1) + 1
      const notes = Object.fromEntries(Object.entries(r.notes || {}).filter(([, x]) => x))
      return { related_exercise_id: r.related_exercise_id, type: r.type, reason: r.reason || null, notes: Object.keys(notes).length ? notes : null, sort_order: counters[r.type] }
    }),
    seo_title: v.seo_title,
    seo_description: v.seo_description,
  }
  TEXTS.forEach((f) => (payload[f] = v[f]))
  if (v.thumbnail === null && original?.thumbnail_url) payload.remove_thumbnail = true
  return payload
}

function ChipToggle({ selected, onClick, label, icon, color }) {
  const theme = useTheme()
  const c = color || theme.palette.primary.main
  return (
    <Chip
      clickable
      onClick={onClick}
      label={label}
      icon={selected ? <CheckRoundedIcon /> : icon}
      variant={selected ? 'filled' : 'outlined'}
      aria-pressed={selected}
      sx={{ height: 34, px: 0.5, fontWeight: 600, ...(selected && { bgcolor: alpha(c, 0.16), border: `1px solid ${alpha(c, 0.45)}`, '& .MuiChip-icon': { color: c } }), '& .MuiChip-icon': { fontSize: 16, marginInlineStart: 1, ...(color && !selected && { color }) } }}
    />
  )
}

function TrackingExplainer({ type, schema }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const def = schema?.find((s) => s.value === type)
  return (
    <Box sx={{ p: 2, borderRadius: 3, bgcolor: alpha(theme.fc.brand.primary, 0.06), border: `1px solid ${alpha(theme.fc.brand.primary, 0.25)}` }}>
      <Stack direction="row" spacing={1.25} alignItems="center">
        <TrackingIcon type={type} sx={{ color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }} />
        <Typography variant="subtitle2">{t(`exercises.tracking.${type}`)}</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
        {t(`exercises.trackingHelp.${type}`)}
      </Typography>
      {def?.log_fields?.length > 0 && (
        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" alignItems="center" sx={{ mt: 1.25 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {t('exercises.admin.playerLogs')}:
          </Typography>
          {def.log_fields.map((f) => (
            <Chip key={f} size="small" label={t(`exercises.logFields.${f}`, { defaultValue: f })} />
          ))}
        </Stack>
      )}
    </Box>
  )
}

/** Create / edit an exercise (multi-section form). */
export default function ExerciseFormPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const key = useAdminKey()
  const facetsQuery = useFacets()
  const facets = facetsQuery.data
  const query = useQuery({ queryKey: ['admin', 'exercises', 'detail', id, ...key], queryFn: () => adminExercisesApi.get(id), enabled: isEdit })
  const original = query.data

  const methods = useForm({ defaultValues: defaultsFrom(null) })
  const { control, handleSubmit, setError, reset, formState } = methods
  useEffect(() => {
    if (original) reset(defaultsFrom(original))
  }, [original, reset])

  const onServerError = useServerErrors(setError, { toastOnValidation: true })
  const mutation = useMutation({
    mutationFn: async (v) => {
      const payload = toPayload(v, original)
      let saved = isEdit ? await adminExercisesApi.update(id, payload) : await adminExercisesApi.create(payload)
      if (v.thumbnail instanceof File) saved = await adminExercisesApi.update(saved.id, { thumbnail: v.thumbnail })
      return saved
    },
    onSuccess: (saved) => {
      reset(defaultsFrom(saved))
      qc.invalidateQueries({ queryKey: ['admin', 'exercises'] })
      qc.invalidateQueries({ queryKey: ['exlib'] })
      toast.success(isEdit ? t('exercises.admin.saved') : t('exercises.admin.created'))
      navigate(isEdit ? `/admin/exercises/${saved.id}` : `/admin/exercises/${saved.id}/edit`, { replace: !isEdit })
    },
    onError: onServerError,
  })
  useUnsavedChangesGuard(formState.isDirty && !mutation.isPending && !mutation.isSuccess)

  const trackingType = useWatch({ control, name: 'tracking_type' })
  const videoUrl = useWatch({ control, name: 'video_url' })
  const embed = embedUrlFor(videoUrl)
  const enumOptions = (list, ns) => (list || []).map((v) => ({ value: v, label: t(`exercises.${ns}.${v}`) }))
  const patternOptions = useMemo(() => (facets?.movement_patterns || []).map((p) => ({ value: p.id, label: p.name })), [facets])

  if (isEdit && query.isLoading) return <DetailPageSkeleton />
  if (isEdit && query.isError) return <Card><ErrorState error={query.error} onRetry={query.refetch} /></Card>
  if (facetsQuery.isError) return <Card><ErrorState error={facetsQuery.error} onRetry={facetsQuery.refetch} /></Card>

  const readOnly = isEdit && original && original.can_edit === false

  return (
    <>
      <PageHeader title={isEdit ? original?.name || t('exercises.admin.editTitle') : t('exercises.admin.createTitle')} subtitle={isEdit ? t('exercises.admin.editTitle') : undefined} />
      {readOnly && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('exercises.globalHint')}
        </Alert>
      )}
      <Grid container spacing={3}>
        <Grid size={{ lg: 2.5 }} sx={{ display: { xs: 'none', lg: 'block' } }}>
          <Stack component="nav" spacing={0.25} sx={{ position: 'sticky', top: 88 }} aria-label={t('exercises.admin.editTitle')}>
            {SECTIONS.map((s) => (
              <Link key={s} href={`#sec-${s}`} underline="none" color="text.secondary" sx={{ px: 1.5, py: 0.75, borderRadius: 2, fontWeight: 500, fontSize: '0.875rem', '&:hover': { bgcolor: 'action.hover', color: 'text.primary' } }}>
                {t(`exercises.admin.sections.${s}`)}
              </Link>
            ))}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 9.5 }}>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
              <Card sx={{ px: { xs: 2, md: 3.5 }, py: { xs: 2, md: 3 }, '& [id^="sec-"]': { scrollMarginTop: 90 } }}>
                <Box id="sec-basics" />
                <FormSection title={t('exercises.admin.sections.basics')} description={t('exercises.admin.sections.basicsText')}>
                  <FormTranslatableField name="name" label={t('exercises.admin.fields.name')} />
                  <FormTranslatableField name="description" label={t('exercises.admin.fields.description')} multiline rows={3} requiredLocales={[]} />
                  <FormTextField name="slug" label={t('exercises.admin.fields.slug')} helperText={t('exercises.admin.fields.slugHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
                </FormSection>

                <Box id="sec-classification" />
                <FormSection title={t('exercises.admin.sections.classification')} description={t('exercises.admin.sections.classificationText')}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormSelect name="tracking_type" label={t('exercises.admin.fields.tracking')} required options={(facets?.tracking_types || []).map((x) => ({ value: x.value, label: t(`exercises.tracking.${x.value}`) }))} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormSelect name="difficulty" label={t('exercises.admin.fields.difficulty')} options={enumOptions(facets?.difficulties, 'difficulty')} />
                    </Grid>
                    <Grid size={12}>{trackingType && <TrackingExplainer type={trackingType} schema={facets?.tracking_types} />}</Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormSelect name="mechanic" label={t('exercises.admin.fields.mechanic')} allowEmpty options={enumOptions(facets?.mechanics, 'mechanic')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormSelect name="laterality" label={t('exercises.admin.fields.laterality')} options={enumOptions(facets?.laterality, 'laterality')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormSelect name="force" label={t('exercises.admin.fields.force')} allowEmpty options={enumOptions(facets?.forces, 'force')} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormSelect name="movement_pattern_id" label={t('exercises.admin.fields.pattern')} allowEmpty options={patternOptions} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormSelect name="status" label={t('exercises.admin.fields.status')} options={enumOptions(facets?.statuses || ['draft', 'published', 'archived'], 'status')} />
                    </Grid>
                  </Grid>
                  <FormSwitch name="allow_substitution" label={t('exercises.admin.fields.allowSubstitution')} description={t('exercises.admin.fields.allowSubstitutionHelp')} />
                </FormSection>

                <Box id="sec-muscles" />
                <FormSection title={t('exercises.admin.sections.muscles')} description={t('exercises.admin.sections.musclesText')}>
                  <Controller name="muscles" control={control} render={({ field, fieldState }) => <MusclePicker value={field.value} onChange={field.onChange} muscleTree={facets?.muscles} error={fieldState.error?.message} />} />
                </FormSection>

                <Box id="sec-equipment" />
                <FormSection title={t('exercises.admin.sections.equipment')} description={t('exercises.admin.sections.equipmentText')}>
                  <Controller
                    name="equipment"
                    control={control}
                    render={({ field }) => {
                      const sel = field.value || []
                      const has = (eid) => sel.some((e) => e.id === eid)
                      return (
                        <Box>
                          <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                            {(facets?.equipment || []).map((e) => (
                              <ChipToggle key={e.id} selected={has(e.id)} label={e.name} onClick={() => field.onChange(has(e.id) ? sel.filter((x) => x.id !== e.id) : [...sel, { id: e.id, is_optional: false }])} />
                            ))}
                          </Stack>
                          {sel.length > 0 && (
                            <Stack spacing={0.5} sx={{ mt: 2 }}>
                              {sel.map((s) => (
                                <Stack key={s.id} direction="row" alignItems="center" sx={{ px: 1.5, py: 0.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }}>
                                    {(facets?.equipment || []).find((e) => e.id === s.id)?.name || `#${s.id}`}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {t('exercises.admin.fields.optional')}
                                  </Typography>
                                  <Switch size="small" checked={s.is_optional} onChange={(ev) => field.onChange(sel.map((x) => (x.id === s.id ? { ...x, is_optional: ev.target.checked } : x)))} slotProps={{ input: { 'aria-label': t('exercises.admin.fields.optional') } }} />
                                </Stack>
                              ))}
                            </Stack>
                          )}
                        </Box>
                      )
                    }}
                  />
                </FormSection>

                <Box id="sec-categories" />
                <FormSection title={t('exercises.admin.sections.categories')} description={t('exercises.admin.sections.categoriesText')}>
                  <Controller
                    name="category_ids"
                    control={control}
                    render={({ field }) => (
                      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                        {(facets?.categories || []).map((c) => {
                          const on = (field.value || []).includes(c.id)
                          return <ChipToggle key={c.id} selected={on} color={c.color} icon={<CategoryIcon icon={c.icon} />} label={c.name} onClick={() => field.onChange(on ? field.value.filter((x) => x !== c.id) : [...(field.value || []), c.id])} />
                        })}
                      </Stack>
                    )}
                  />
                </FormSection>

                <Box id="sec-instructions" />
                <FormSection title={t('exercises.admin.sections.instructions')} description={t('exercises.admin.sections.instructionsText')}>
                  {TEXTS.map((f) => (
                    <FormTranslatableField key={f} name={f} label={t(`exercises.admin.fields.${TEXT_LABEL[f]}`)} multiline rows={4} requiredLocales={[]} />
                  ))}
                </FormSection>

                <Box id="sec-media" />
                <FormSection title={t('exercises.admin.sections.media')} description={t('exercises.admin.sections.mediaText')}>
                  <FormImageUpload name="thumbnail" label={t('exercises.admin.fields.thumbnail')} aspect="16 / 10" />
                  <FormTextField name="video_url" label={t('exercises.admin.fields.videoUrl')} helperText={t('exercises.admin.fields.videoUrlHelp')} placeholder="https://www.youtube.com/watch?v=…" slotProps={{ htmlInput: { dir: 'ltr' } }} />
                  {embed && (
                    <Box sx={{ borderRadius: 3, overflow: 'hidden', border: `1px solid ${theme.fc.border}`, maxWidth: 520 }}>
                      <Box component="iframe" src={embed} title={t('exercises.admin.preview')} allowFullScreen sx={{ border: 0, width: '100%', aspectRatio: '16 / 9', display: 'block' }} />
                    </Box>
                  )}
                  {isEdit ? (
                    <MediaManager exerciseId={id} />
                  ) : (
                    <Alert severity="info" variant="outlined">
                      {t('exercises.admin.saveFirst')}
                    </Alert>
                  )}
                </FormSection>

                <Box id="sec-relations" />
                <FormSection title={t('exercises.admin.sections.relations')} description={t('exercises.admin.sections.relationsText')}>
                  <Controller name="relations" control={control} render={({ field }) => <RelationsEditor value={field.value} onChange={field.onChange} selfId={original?.id} />} />
                </FormSection>

                <Box id="sec-seo" />
                <FormSection title={t('exercises.admin.sections.seo')} description={t('exercises.admin.sections.seoText')}>
                  <FormTranslatableField name="seo_title" label={t('exercises.admin.fields.seoTitle')} requiredLocales={[]} />
                  <FormTranslatableField name="seo_description" label={t('exercises.admin.fields.seoDescription')} multiline rows={2} requiredLocales={[]} />
                </FormSection>
              </Card>
              <FormActions sticky loading={mutation.isPending} disabled={readOnly} onCancel={() => navigate(isEdit ? `/admin/exercises/${id}` : '/admin/exercises')} />
            </form>
          </FormProvider>
        </Grid>
      </Grid>
    </>
  )
}
