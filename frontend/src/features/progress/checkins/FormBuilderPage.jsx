import { useEffect, useMemo, useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, Menu, MenuItem, Stack, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded'
import { FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { FormActions, FormNumberField, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import SortableList from '../../admin/shared/SortableList'
import { checkInFormsApi } from '../api'
import AssignDialog from './AssignDialog'
import QuestionInput from './QuestionInput'
import '../i18n'

export const QUESTION_TYPES = ['text', 'textarea', 'number', 'rating', 'yes_no', 'select', 'multiselect', 'scale', 'photo', 'date']
const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'once', 'custom']
const METRICS = ['sleep', 'sleep_hours', 'energy', 'stress', 'soreness', 'fatigue', 'mood', 'weight', 'training_quality', 'nutrition_adherence']
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]
const EMPTY_TR = { en: '', ar: '' }
const hasOptions = (type) => type === 'select' || type === 'multiselect'
const hasRange = (type) => type === 'number' || type === 'scale' || type === 'rating'

const newQuestion = (type) => ({
  qid: null, type, label: { ...EMPTY_TR }, help_text: { ...EMPTY_TR }, is_required: false, metric_key: '',
  min: type === 'scale' ? 1 : type === 'rating' ? 1 : '', max: type === 'scale' ? 10 : type === 'rating' ? 5 : '',
  options: hasOptions(type) ? [{ value: 'opt1', label: { ...EMPTY_TR } }, { value: 'opt2', label: { ...EMPTY_TR } }] : [],
})

const fromApi = (f) => ({
  name: f.translations?.name || { en: f.name, ar: '' },
  description: f.translations?.description || { en: f.description || '', ar: '' },
  frequency: f.frequency, custom_days: f.custom_days ?? '', due_weekday: f.due_weekday ?? '', is_active: f.is_active,
  questions: (f.questions || []).map((q) => ({
    qid: q.id, type: q.type, label: q.translations?.label || { en: q.label, ar: '' }, help_text: q.translations?.help_text || { en: q.help_text || '', ar: '' },
    is_required: Boolean(q.is_required), metric_key: q.metric_key || '', min: q.min ?? '', max: q.max ?? '',
    options: (q.options || []).map((o) => ({ value: o.value, label: o.translations || { en: o.label, ar: '' } })),
  })),
})

const clean = (tr) => { const o = {}; Object.entries(tr || {}).forEach(([k, v]) => { if (v && String(v).trim()) o[k] = v }); return o }
const toPayload = (v) => ({
  name: clean(v.name), description: Object.keys(clean(v.description)).length ? clean(v.description) : null, frequency: v.frequency,
  custom_days: v.frequency === 'custom' ? Number(v.custom_days) || null : null, due_weekday: v.due_weekday === '' ? null : Number(v.due_weekday), is_active: Boolean(v.is_active),
  questions: v.questions.map((q) => ({
    ...(q.qid ? { id: q.qid } : {}), type: q.type, label: clean(q.label), help_text: Object.keys(clean(q.help_text)).length ? clean(q.help_text) : null, is_required: Boolean(q.is_required),
    metric_key: q.metric_key || null,
    ...(hasRange(q.type) ? { min: q.min === '' ? null : Number(q.min), max: q.max === '' ? null : Number(q.max) } : {}),
    ...(hasOptions(q.type) ? { options: q.options.map((o, i) => ({ value: String(o.value || `opt${i + 1}`), label: clean(o.label) })) } : {}),
  })),
})

function OptionsEditor({ index }) {
  const { t } = useTranslation()
  const { fields, append, remove } = useFieldArray({ name: `questions.${index}.options`, keyName: '_k' })
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{t('progress.checkins.options')}</Typography>
      <Stack spacing={1.5}>
        {fields.map((f, i) => (
          <Stack key={f._k} direction="row" spacing={1} alignItems="flex-start">
            <Box sx={{ flex: 1 }}><FormTranslatableField name={`questions.${index}.options.${i}.label`} label={t('progress.checkins.optionLabel', { n: i + 1 })} /></Box>
            <IconButton aria-label={t('common.delete')} disabled={fields.length <= 2} onClick={() => remove(i)} sx={{ mt: 3 }}><DeleteOutlineRoundedIcon /></IconButton>
          </Stack>
        ))}
      </Stack>
      <Button size="small" startIcon={<AddRoundedIcon />} sx={{ mt: 1 }} onClick={() => append({ value: `opt${Date.now().toString(36)}`, label: { ...EMPTY_TR } })}>{t('progress.checkins.addOption')}</Button>
    </Box>
  )
}

function QuestionEditor({ index, type }) {
  const { t } = useTranslation()
  return (
    <Stack spacing={2} sx={{ pt: 2 }}>
      <FormTranslatableField name={`questions.${index}.label`} label={t('progress.checkins.questionLabel')} />
      <FormTranslatableField name={`questions.${index}.help_text`} label={t('progress.checkins.helpText')} requiredLocales={[]} />
      {hasOptions(type) && <OptionsEditor index={index} />}
      {hasRange(type) && (
        <Stack direction="row" spacing={2}>
          <FormNumberField name={`questions.${index}.min`} label={t('progress.checkins.min')} />
          <FormNumberField name={`questions.${index}.max`} label={t('progress.checkins.max')} />
        </Stack>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
        <FormSelect name={`questions.${index}.metric_key`} label={t('progress.checkins.metricKey')} allowEmpty emptyLabel={t('progress.checkins.noMetric')} helperText={t('progress.checkins.metricHint')} options={METRICS.map((m) => ({ value: m, label: t(`progress.checkins.metric.${m}`) }))} />
        <FormSwitch name={`questions.${index}.is_required`} label={t('progress.checkins.required')} />
      </Stack>
    </Stack>
  )
}

function Preview({ control }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const name = useWatchValue(control, 'name')
  const questions = useWatch({ control, name: 'questions' }) || []
  const lang = i18n.language?.slice(0, 2)
  const pick = (tr) => (tr && (tr[lang] || tr.en || Object.values(tr).find(Boolean))) || ''
  const [values, setValues] = useState({})
  return (
    <SectionCard title={t('progress.checkins.preview')} subtitle={t('progress.checkins.previewHint')} variant="sunken">
      <Box sx={{ mt: 2, mx: 'auto', maxWidth: 420, p: 2.5, borderRadius: 5, bgcolor: 'background.paper', border: `1px solid ${theme.fc.border}` }}>
        <Typography variant="h4">{pick(name) || t('progress.checkins.untitled')}</Typography>
        <Stack spacing={3} divider={<Box sx={{ borderTop: `1px solid ${theme.fc.border}` }} />} sx={{ mt: 2.5 }}>
          {questions.map((q, i) => (
            <QuestionInput key={i} q={{ type: q.type, label: pick(q.label) || t('progress.checkins.untitledQuestion'), help_text: pick(q.help_text), is_required: q.is_required, min: q.min === '' ? undefined : Number(q.min), max: q.max === '' ? undefined : Number(q.max), options: (q.options || []).map((o) => ({ value: o.value, label: pick(o.label) || '…' })) }}
              value={values[i]} onChange={(v) => setValues((s) => ({ ...s, [i]: v }))} />
          ))}
        </Stack>
      </Box>
    </SectionCard>
  )
}
const useWatchValue = (control, name) => useWatch({ control, name })

export default function FormBuilderPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const [openIdx, setOpenIdx] = useState(0)
  const [addAnchor, setAddAnchor] = useState(null)
  const [assign, setAssign] = useState(null)
  const methods = useForm({ defaultValues: { name: { ...EMPTY_TR }, description: { ...EMPTY_TR }, frequency: 'weekly', custom_days: '', due_weekday: 0, is_active: true, questions: [newQuestion('rating')] } })
  const { control, handleSubmit, reset, setError, watch, formState } = methods
  const { fields, append, remove, move } = useFieldArray({ control, name: 'questions', keyName: '_k' })
  const onServerError = useServerErrors(setError)
  const q = useQuery({ queryKey: ['progress', 'forms', id], queryFn: () => checkInFormsApi.get(id), enabled: editing })
  useEffect(() => { if (q.data) reset(fromApi(q.data)) }, [q.data, reset])

  const mutation = useMutation({
    mutationFn: (v) => (editing ? checkInFormsApi.update(id, toPayload(v)) : checkInFormsApi.create(toPayload(v))),
    onSuccess: (saved) => {
      toast.success(t('progress.checkins.formSaved'))
      qc.invalidateQueries({ queryKey: ['progress', 'forms'] })
      navigate(editing ? '..' : `../${saved.id}/edit`, { relative: 'path' })
    },
    onError: onServerError,
  })
  useUnsavedChangesGuard(formState.isDirty && !mutation.isSuccess)
  const frequency = watch('frequency')
  const questions = useWatch({ control, name: 'questions' }) || []
  const pickLabel = (qq) => (qq?.label?.en || qq?.label?.ar || '')

  if (editing && q.isLoading) return <DetailSkeleton />
  if (editing && q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />

  const addQuestion = (type) => { setAddAnchor(null); append(newQuestion(type)); setOpenIdx(fields.length) }
  const onSubmit = handleSubmit((v) => {
    const missing = v.questions.findIndex((x) => !x.label?.en?.trim() && !x.label?.ar?.trim())
    if (missing >= 0) { setOpenIdx(missing); setError(`questions.${missing}.label.en`, { type: 'required', message: t('progress.checkins.labelRequired') }); return }
    mutation.mutate(v)
  })

  return (
    <FormProvider {...methods}>
      <Stack spacing={3} component="form" onSubmit={onSubmit} noValidate>
        <PageHeader
          title={t(editing ? 'progress.checkins.editForm' : 'progress.checkins.newForm')}
          subtitle={t('progress.checkins.builderSubtitle')}
          actions={editing && <Button startIcon={<GroupAddRoundedIcon />} onClick={() => setAssign(q.data)}>{t('progress.checkins.assign')}</Button>}
        />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={3}>
              <SectionCard title={t('progress.checkins.details')}>
                <Stack spacing={2} sx={{ mt: 2 }}>
                  <FormTranslatableField name="name" label={t('progress.checkins.formName')} />
                  <FormTranslatableField name="description" label={t('progress.checkins.formDescription')} requiredLocales={[]} multiline rows={2} />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <FormSelect name="frequency" label={t('progress.checkins.frequency')} options={FREQUENCIES.map((f) => ({ value: f, label: t(`progress.checkins.freq.${f}`) }))} />
                    {frequency === 'custom' && <FormNumberField name="custom_days" label={t('progress.checkins.customDays')} min={1} max={365} required />}
                    <FormSelect name="due_weekday" label={t('progress.checkins.dueWeekday')} allowEmpty emptyLabel={t('progress.checkins.anyDay')} options={WEEKDAYS.map((d) => ({ value: d, label: t(`progress.checkins.weekday.${d}`) }))} />
                  </Stack>
                  <FormSwitch name="is_active" label={t('progress.checkins.active')} />
                </Stack>
              </SectionCard>

              <SectionCard title={t('progress.checkins.questions')} subtitle={t('progress.checkins.questionsHint')}
                action={<Button size="small" variant="outlined" startIcon={<AddRoundedIcon />} onClick={(e) => setAddAnchor(e.currentTarget)}>{t('progress.checkins.addQuestion')}</Button>}>
                <Box sx={{ mt: 2 }}>
                  <SortableList
                    items={fields} getId={(f) => f._k}
                    onReorder={(next) => {
                      const cur = fields.map((f) => f._k); const ids = next.map((n) => n._k)
                      const d = cur.findIndex((k, i) => k !== ids[i]); if (d < 0) return
                      const from = ids[d] === cur[d + 1] ? d : cur.indexOf(ids[d])
                      const to = ids.indexOf(cur[from]); move(from, to); setOpenIdx(to)
                    }}
                    renderItem={(f) => {
                      const i = fields.findIndex((x) => x._k === f._k)
                      const qq = questions[i] || {}
                      const open = openIdx === i
                      return (
                        <Box sx={{ my: 0.75, borderRadius: 3, border: `1px solid ${open ? alpha(theme.fc.brand.primary, 0.5) : theme.fc.border}`, bgcolor: open ? alpha(theme.fc.brand.primary, 0.03) : 'background.paper' }}>
                          <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 1.25, cursor: 'pointer' }} onClick={() => setOpenIdx(open ? -1 : i)}>
                            <Chip size="small" label={t(`progress.checkins.qtype.${qq.type}`)} />
                            <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }} noWrap>{pickLabel(qq) || t('progress.checkins.untitledQuestion')}{qq.is_required ? ' *' : ''}</Typography>
                            <IconButton size="small" aria-label={t('common.delete')} disabled={fields.length <= 1} onClick={(e) => { e.stopPropagation(); remove(i); setOpenIdx(-1) }}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
                            <ExpandMoreRoundedIcon sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s', color: 'text.secondary' }} />
                          </Stack>
                          {open && <Box sx={{ px: 2, pb: 2 }}><QuestionEditor index={i} type={qq.type} /></Box>}
                        </Box>
                      )
                    }}
                  />
                </Box>
              </SectionCard>
              <FormActions loading={mutation.isPending} onCancel={() => navigate(-1)} sticky />
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}><Box sx={{ position: { lg: 'sticky' }, top: 88 }}><Preview control={control} /></Box></Grid>
        </Grid>
        <Menu anchorEl={addAnchor} open={Boolean(addAnchor)} onClose={() => setAddAnchor(null)}>
          {QUESTION_TYPES.map((qt) => <MenuItem key={qt} onClick={() => addQuestion(qt)}>{t(`progress.checkins.qtype.${qt}`)}</MenuItem>)}
        </Menu>
      </Stack>
      <AssignDialog form={assign} onClose={() => setAssign(null)} />
    </FormProvider>
  )
}
