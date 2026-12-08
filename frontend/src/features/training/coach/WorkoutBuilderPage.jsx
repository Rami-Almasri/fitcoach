import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Box, Button, Chip, FormControlLabel, IconButton, MenuItem, Paper, Stack, Switch, TextField, Typography, alpha, useTheme,
} from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import LinkRoundedIcon from '@mui/icons-material/LinkRounded'
import LinkOffRoundedIcon from '@mui/icons-material/LinkOffRounded'
import SaveRoundedIcon from '@mui/icons-material/SaveRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { useToast } from '../../../app/ToastProvider'
import { useUnsavedChangesGuard } from '../../../components/form'
import { api, unwrap } from '../../../api/client'
import { adminTemplatesApi, coachWorkoutsApi } from '../api'
import { useWeightUnit } from '../units'
import { GROUP_TYPES, exerciseItem, fromApi, labels, mapErrors, nextGroupKey, toApi, uid } from './builderState'
import ExerciseCard from './ExerciseCard'
import ExercisePickerDrawer from './ExercisePickerDrawer'
import '../i18n'

const EMPTY = { name: { en: '', ar: '' }, description: '', goal_id: null, difficulty: 'intermediate', estimated_duration_minutes: '', notes: '', is_template: false, template_category: '', status: 'active', groups: [], exercises: [] }

/** Visual workout builder (coach) / template builder (admin). */
export default function WorkoutBuilderPage({ admin = false }) {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const w = useWeightUnit()
  const resource = admin ? adminTemplatesApi : coachWorkoutsApi
  const base = admin ? '/admin/workout-templates' : '/coach/workouts'

  const [state, setState] = useState(() => ({ ...EMPTY, is_template: admin }))
  const [dirty, setDirty] = useState(false)
  const [selected, setSelected] = useState([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [errors, setErrors] = useState({})
  useUnsavedChangesGuard(dirty)

  const q = useQuery({ queryKey: ['workout', admin, id], queryFn: () => resource.get(id), enabled: isEdit })
  useEffect(() => {
    if (q.data) setState(fromApi(q.data, w))
  }, [q.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const goalsQ = useQuery({ queryKey: ['lookups', 'training_goals'], queryFn: () => api.get('/lookups', { params: { types: 'training_goals' } }).then(unwrap), staleTime: 300_000 })
  const goals = goalsQ.data?.training_goals || []

  const patch = useCallback((p) => {
    setState((s) => ({ ...s, ...p }))
    setDirty(true)
  }, [])
  const patchExercise = useCallback((uidKey, p) => {
    setState((s) => ({ ...s, exercises: s.exercises.map((e) => (e.uid === uidKey ? { ...e, ...p } : e)) }))
    setDirty(true)
  }, [])

  const lbls = useMemo(() => labels(state.exercises), [state.exercises])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setState((s) => {
      const from = s.exercises.findIndex((e) => e.uid === active.id)
      const to = s.exercises.findIndex((e) => e.uid === over.id)
      const moved = arrayMove(s.exercises, from, to)
      // A moved item joins the group of its new neighbours only if both sides share it; otherwise it leaves its group.
      const item = moved[to]
      const prev = moved[to - 1]
      const next = moved[to + 1]
      const keep = item.group_key && (prev?.group_key === item.group_key || next?.group_key === item.group_key)
      moved[to] = { ...item, group_key: keep ? item.group_key : prev?.group_key && prev.group_key === next?.group_key ? prev.group_key : keep ? item.group_key : null }
      return { ...s, exercises: moved }
    })
    setDirty(true)
  }

  const groupSelected = (type) => {
    if (selected.length < 2) return
    setState((s) => {
      const key = nextGroupKey(s.groups)
      const first = s.exercises.findIndex((e) => selected.includes(e.uid))
      const picked = s.exercises.filter((e) => selected.includes(e.uid)).map((e) => ({ ...e, group_key: key }))
      const rest = s.exercises.filter((e) => !selected.includes(e.uid))
      rest.splice(Math.min(first, rest.length), 0, ...picked)
      return { ...s, groups: [...s.groups, { key, type, rounds: picked[0]?.sets.length || 3, rest_seconds: 90, time_cap_seconds: '', emom_interval_seconds: type === 'emom' ? 60 : '' }], exercises: rest }
    })
    setSelected([])
    setDirty(true)
  }
  const ungroup = (key) => {
    setState((s) => ({ ...s, groups: s.groups.filter((g) => g.key !== key), exercises: s.exercises.map((e) => (e.group_key === key ? { ...e, group_key: null } : e)) }))
    setDirty(true)
  }
  const patchGroup = (key, p) => {
    setState((s) => ({ ...s, groups: s.groups.map((g) => (g.key === key ? { ...g, ...p } : g)) }))
    setDirty(true)
  }

  const save = useMutation({
    mutationFn: (payload) => (isEdit ? resource.update(id, payload) : resource.create(payload)),
    onSuccess: (saved) => {
      setDirty(false)
      setErrors({})
      toast.success(t('training.builder.saved'))
      qc.invalidateQueries({ queryKey: ['workouts'] })
      if (!isEdit && saved?.id) navigate(`${base}/${saved.id}/edit`, { replace: true })
      else if (saved) setState(fromApi(saved, w))
    },
    onError: (e) => {
      if (e?.status === 422) {
        setErrors(mapErrors(e.errors, state))
        toast.error(e.message || t('training.builder.fixErrors'))
      } else toast.error(e)
    },
  })

  if (isEdit && q.isLoading) return <DetailSkeleton />
  if (isEdit && q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />

  // Render list: consecutive exercises sharing a group_key are wrapped in a group container.
  const blocks = []
  state.exercises.forEach((e) => {
    const last = blocks[blocks.length - 1]
    if (e.group_key && last?.key === e.group_key) last.items.push(e)
    else blocks.push({ key: e.group_key, items: [e] })
  })

  const totalSets = state.exercises.reduce((n, e) => n + e.sets.length, 0)

  return (
    <Box sx={{ pb: 12 }}>
      <PageHeader
        title={isEdit ? state.name.en || t('training.builder.editTitle') : admin ? t('training.builder.newTemplate') : t('training.builder.newTitle')}
        eyebrow={t('training.builder.eyebrow')}
      />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionCard title={t('training.builder.details')} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <Stack spacing={2}>
              <TextField label={t('training.builder.nameEn')} value={state.name.en} onChange={(e) => patch({ name: { ...state.name, en: e.target.value } })} required error={Boolean(errors.name)} helperText={errors.name} />
              <TextField label={t('training.builder.nameAr')} value={state.name.ar} onChange={(e) => patch({ name: { ...state.name, ar: e.target.value } })} inputProps={{ dir: 'rtl' }} />
              <TextField label={t('training.builder.description')} value={state.description} onChange={(e) => patch({ description: e.target.value })} multiline minRows={2} />
              <Stack direction="row" spacing={1.5}>
                <TextField select fullWidth label={t('training.builder.difficulty')} value={state.difficulty} onChange={(e) => patch({ difficulty: e.target.value })}>
                  {['beginner', 'intermediate', 'advanced'].map((d) => <MenuItem key={d} value={d}>{t(`training.difficulty.${d}`)}</MenuItem>)}
                </TextField>
                <TextField fullWidth label={t('training.builder.duration')} value={state.estimated_duration_minutes} onChange={(e) => patch({ estimated_duration_minutes: e.target.value })} inputProps={{ inputMode: 'numeric' }} />
              </Stack>
              <TextField select label={t('training.builder.goal')} value={state.goal_id ?? ''} onChange={(e) => patch({ goal_id: e.target.value || null })}>
                <MenuItem value="">—</MenuItem>
                {goals.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
              </TextField>
              <TextField label={t('training.builder.notes')} value={state.notes} onChange={(e) => patch({ notes: e.target.value })} multiline minRows={2} helperText={t('training.builder.notesHelp')} />
              {!admin && (
                <FormControlLabel control={<Switch checked={state.is_template} onChange={(e) => patch({ is_template: e.target.checked })} />} label={t('training.builder.saveAsTemplate')} />
              )}
              {state.is_template && <TextField label={t('training.builder.category')} value={state.template_category} onChange={(e) => patch({ template_category: e.target.value })} placeholder="hypertrophy" />}
            </Stack>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              <Typography variant="h6" fontWeight={800} sx={{ flex: 1 }}>{t('training.builder.exercises')}</Typography>
              {selected.length >= 2 && (
                <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', rowGap: 0.75 }}>
                  {GROUP_TYPES.map((gt) => (
                    <Chip key={gt} icon={<LinkRoundedIcon />} label={t(`training.group.${gt}`)} onClick={() => groupSelected(gt)} color="secondary" variant="outlined" />
                  ))}
                </Stack>
              )}
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setPickerOpen(true)} sx={{ borderRadius: 999 }}>{t('training.builder.addExercises')}</Button>
            </Stack>
            {selected.length === 1 && <Typography variant="caption" color="text.secondary">{t('training.builder.groupHint')}</Typography>}

            {state.exercises.length === 0 ? (
              <SectionCard>
                <EmptyState icon={<FitnessCenterRoundedIcon />} title={t('training.builder.emptyTitle')} description={t('training.builder.emptyText')} action={{ label: t('training.builder.addExercises'), onClick: () => setPickerOpen(true) }} />
              </SectionCard>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={state.exercises.map((e) => e.uid)} strategy={verticalListSortingStrategy}>
                  <Stack spacing={1.25}>
                    {blocks.map((b, bi) => {
                      const cards = b.items.map((item) => (
                        <ExerciseCard
                          key={item.uid}
                          item={item}
                          label={lbls[item.uid]}
                          unit={w.unit}
                          distanceUnit={w.distanceUnit}
                          errors={errors}
                          selected={selected.includes(item.uid)}
                          onSelect={(on) => setSelected((s) => (on ? [...s, item.uid] : s.filter((x) => x !== item.uid)))}
                          onChange={(p) => patchExercise(item.uid, p)}
                          onRemove={() => { setState((s) => ({ ...s, exercises: s.exercises.filter((e) => e.uid !== item.uid) })); setDirty(true) }}
                          onDuplicate={() => {
                            setState((s) => {
                              const i = s.exercises.findIndex((e) => e.uid === item.uid)
                              const copy = { ...item, uid: uid(), id: null, sets: item.sets.map((x) => ({ ...x, uid: uid() })) }
                              const list = [...s.exercises]
                              list.splice(i + 1, 0, copy)
                              return { ...s, exercises: list }
                            })
                            setDirty(true)
                          }}
                        />
                      ))
                      if (!b.key) return <Box key={`b${bi}`}>{cards}</Box>
                      const g = state.groups.find((x) => x.key === b.key) || { type: 'superset' }
                      return (
                        <Paper key={`g${b.key}`} variant="outlined" sx={{ p: 1.25, borderRadius: 4, borderColor: alpha(theme.palette.secondary.main, 0.45), bgcolor: alpha(theme.palette.secondary.main, 0.04), borderInlineStartWidth: 4 }}>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25, flexWrap: 'wrap', rowGap: 1 }}>
                            <TextField select size="small" value={g.type} onChange={(e) => patchGroup(b.key, { type: e.target.value })} sx={{ minWidth: 150 }}>
                              {GROUP_TYPES.map((gt) => <MenuItem key={gt} value={gt}>{t(`training.group.${gt}`)}</MenuItem>)}
                            </TextField>
                            <TextField size="small" label={t('training.builder.rounds')} value={g.rounds} onChange={(e) => patchGroup(b.key, { rounds: e.target.value })} sx={{ width: 90 }} inputProps={{ inputMode: 'numeric' }} />
                            <TextField size="small" label={t('training.builder.restAfter')} value={g.rest_seconds} onChange={(e) => patchGroup(b.key, { rest_seconds: e.target.value })} sx={{ width: 120 }} inputProps={{ inputMode: 'numeric' }} />
                            {(g.type === 'amrap' || g.type === 'circuit') && <TextField size="small" label={t('training.builder.timeCap')} value={g.time_cap_seconds} onChange={(e) => patchGroup(b.key, { time_cap_seconds: e.target.value })} sx={{ width: 120 }} />}
                            {g.type === 'emom' && <TextField size="small" label={t('training.builder.interval')} value={g.emom_interval_seconds} onChange={(e) => patchGroup(b.key, { emom_interval_seconds: e.target.value })} sx={{ width: 120 }} />}
                            <Box sx={{ flex: 1 }} />
                            <IconButton size="small" onClick={() => ungroup(b.key)} aria-label={t('training.builder.ungroup')}><LinkOffRoundedIcon fontSize="small" /></IconButton>
                          </Stack>
                          <Stack spacing={1}>{cards}</Stack>
                        </Paper>
                      )
                    })}
                  </Stack>
                </SortableContext>
              </DndContext>
            )}
          </Stack>
        </Grid>
      </Grid>

      {/* Sticky save bar */}
      <Paper elevation={0} sx={{ position: 'fixed', bottom: 16, insetInlineEnd: 16, insetInlineStart: { xs: 16, md: 'auto' }, zIndex: theme.zIndex.appBar, p: 1.25, borderRadius: 999, border: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.background.paper, 0.9), backdropFilter: 'blur(12px)', boxShadow: theme.shadows[6] }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1 }}>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>
            {t('training.builder.summary', { exercises: state.exercises.length, sets: totalSets })}
          </Typography>
          <TextField select size="small" value={state.status} onChange={(e) => patch({ status: e.target.value })} sx={{ minWidth: 120 }}>
            <MenuItem value="draft">{t('training.builder.draft')}</MenuItem>
            <MenuItem value="active">{t('training.builder.active')}</MenuItem>
          </TextField>
          <Button variant="contained" startIcon={<SaveRoundedIcon />} disabled={save.isPending || !state.name.en || !state.exercises.length} onClick={() => save.mutate(toApi(state, w))} sx={{ borderRadius: 999, fontWeight: 800, px: 3 }}>
            {save.isPending ? t('training.session.saving') : t('training.builder.save')}
          </Button>
        </Stack>
      </Paper>

      <ExercisePickerDrawer
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onAdd={(list) => { setState((s) => ({ ...s, exercises: [...s.exercises, ...list.map((ex) => exerciseItem(ex))] })); setDirty(true) }}
      />
    </Box>
  )
}
