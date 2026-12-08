import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, InputAdornment, LinearProgress,
  List, ListItemButton, ListItemText, Menu, MenuItem, Paper, Stack, Switch, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import HotelRoundedIcon from '@mui/icons-material/HotelRounded'
import SaveRoundedIcon from '@mui/icons-material/SaveRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { useToast } from '../../../app/ToastProvider'
import { useUnsavedChangesGuard } from '../../../components/form'
import useDebounce from '../../../hooks/useDebounce'
import { api, unwrap } from '../../../api/client'
import { adminProgramsApi, adminTemplatesApi, coachProgramsApi, coachWorkoutsApi } from '../api'
import { uid } from './builderState'
import { RULE_TYPES, emptyDay, emptyPhase, emptyWeek, programFromApi, programToApi, totalWeeks } from './programState'
import '../i18n'

const EMPTY = { name: { en: '', ar: '' }, description: '', goal_id: null, difficulty: 'intermediate', is_template: true, notes: '', progression_rules: [], phases: [emptyPhase('Phase 1')] }

/** Program builder: phases → weeks × days grid → workouts, plus progression rules. */
export default function ProgramBuilderPage({ admin = false }) {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const resource = admin ? adminProgramsApi : coachProgramsApi
  const base = admin ? '/admin/programs' : '/coach/programs'
  const [s, setS] = useState(EMPTY)
  const [dirty, setDirty] = useState(false)
  const [picker, setPicker] = useState(null) // { pi, wi, day }
  const [dayMenu, setDayMenu] = useState(null)
  useUnsavedChangesGuard(dirty)

  const q = useQuery({ queryKey: ['program', admin, id], queryFn: () => resource.get(id), enabled: isEdit })
  useEffect(() => {
    if (q.data) setS(programFromApi(q.data))
  }, [q.data])
  const goalsQ = useQuery({ queryKey: ['lookups', 'training_goals'], queryFn: () => api.get('/lookups', { params: { types: 'training_goals' } }).then(unwrap), staleTime: 300_000 })

  const update = (fn) => {
    setS((prev) => fn(structuredClone(prev)))
    setDirty(true)
  }
  const dayOf = (week, n) => week.days.find((d) => d.day_number === n)
  const ensureDay = (week, n) => {
    let d = dayOf(week, n)
    if (!d) {
      d = emptyDay(n)
      week.days.push(d)
    }
    return d
  }

  const save = useMutation({
    mutationFn: (payload) => (isEdit ? resource.update(id, payload) : resource.create(payload)),
    onSuccess: (saved) => {
      setDirty(false)
      toast.success(t('training.program.saved'))
      qc.invalidateQueries({ queryKey: ['programs'] })
      if (!isEdit && saved?.id) navigate(`${base}/${saved.id}/edit`, { replace: true })
      else if (saved) setS(programFromApi(saved))
    },
    onError: (e) => toast.error(e),
  })

  const weeksCount = useMemo(() => totalWeeks(s), [s])
  if (isEdit && q.isLoading) return <DetailSkeleton />
  if (isEdit && q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />

  let globalWeek = 0
  return (
    <Box sx={{ pb: 12 }}>
      <PageHeader title={isEdit ? s.name.en || t('training.program.edit') : t('training.program.new')} eyebrow={t('training.program.eyebrow')} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            <SectionCard title={t('training.builder.details')}>
              <Stack spacing={2}>
                <TextField label={t('training.builder.nameEn')} value={s.name.en} onChange={(e) => update((x) => ({ ...x, name: { ...x.name, en: e.target.value } }))} required />
                <TextField label={t('training.builder.nameAr')} value={s.name.ar} onChange={(e) => update((x) => ({ ...x, name: { ...x.name, ar: e.target.value } }))} inputProps={{ dir: 'rtl' }} />
                <TextField label={t('training.builder.description')} value={s.description} onChange={(e) => update((x) => ({ ...x, description: e.target.value }))} multiline minRows={3} />
                <Stack direction="row" spacing={1.5}>
                  <TextField select fullWidth label={t('training.builder.difficulty')} value={s.difficulty} onChange={(e) => update((x) => ({ ...x, difficulty: e.target.value }))}>
                    {['beginner', 'intermediate', 'advanced'].map((d) => <MenuItem key={d} value={d}>{t(`training.difficulty.${d}`)}</MenuItem>)}
                  </TextField>
                  <TextField select fullWidth label={t('training.builder.goal')} value={s.goal_id ?? ''} onChange={(e) => update((x) => ({ ...x, goal_id: e.target.value || null }))}>
                    <MenuItem value="">—</MenuItem>
                    {(goalsQ.data?.training_goals || []).map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
                  </TextField>
                </Stack>
                <TextField label={t('training.builder.notes')} value={s.notes} onChange={(e) => update((x) => ({ ...x, notes: e.target.value }))} multiline minRows={2} />
                <FormControlLabel control={<Switch checked={s.is_template} onChange={(e) => update((x) => ({ ...x, is_template: e.target.checked }))} />} label={t('training.program.template')} />
              </Stack>
            </SectionCard>
            <RulesCard rules={s.progression_rules} onChange={(rules) => update((x) => ({ ...x, progression_rules: rules }))} />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2}>
            {s.phases.map((ph, pi) => (
              <Paper key={ph.uid} variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.06), borderBottom: `1px solid ${theme.palette.divider}` }}>
                  <Chip size="small" color="primary" label={t('training.program.phase', { n: pi + 1 })} sx={{ fontWeight: 800 }} />
                  <TextField variant="standard" value={ph.name} placeholder={t('training.program.phaseName')} onChange={(e) => update((x) => { x.phases[pi].name = e.target.value; return x })} sx={{ flex: 1 }} InputProps={{ disableUnderline: true, sx: { fontWeight: 800, fontSize: '1.05rem' } }} />
                  <Tooltip title={t('training.program.removePhase')}>
                    <span>
                      <IconButton size="small" disabled={s.phases.length < 2} onClick={() => update((x) => { x.phases.splice(pi, 1); return x })}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
                    </span>
                  </Tooltip>
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                  <Box sx={{ minWidth: 820 }}>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '108px repeat(7, 1fr)', px: 1.5, pt: 1 }}>
                      <span />
                      {Array.from({ length: 7 }, (_, d) => (
                        <Typography key={d} variant="caption" color="text.secondary" fontWeight={700} textAlign="center">{t('training.day', { n: d + 1 })}</Typography>
                      ))}
                    </Box>
                    {ph.weeks.map((wk, wi) => {
                      globalWeek += 1
                      const wkNo = globalWeek
                      return (
                        <Box key={wk.uid} sx={{ display: 'grid', gridTemplateColumns: '108px repeat(7, 1fr)', gap: 0.75, px: 1.5, py: 0.75, alignItems: 'stretch', bgcolor: wk.deload ? alpha(theme.palette.info.main, 0.05) : 'transparent' }}>
                          <Stack justifyContent="center" spacing={0.25}>
                            <Stack direction="row" alignItems="center" spacing={0.5}>
                              <Typography fontWeight={800}>{t('training.week', { n: wkNo })}</Typography>
                              <IconButton size="small" onClick={(e) => setDayMenu({ el: e.currentTarget, pi, wi, week: true })} aria-label={t('training.program.weekActions')}><MoreHorizRoundedIcon fontSize="small" /></IconButton>
                            </Stack>
                            {wk.deload && <Chip size="small" color="info" variant="outlined" label={t('training.program.deload')} sx={{ alignSelf: 'flex-start', height: 20, fontSize: 11 }} />}
                          </Stack>
                          {Array.from({ length: 7 }, (_, d) => {
                            const day = dayOf(wk, d + 1)
                            return (
                              <DayCell
                                key={d}
                                day={day}
                                onAdd={() => setPicker({ pi, wi, day: d + 1 })}
                                onRemoveWorkout={(i) => update((x) => { dayOf(x.phases[pi].weeks[wi], d + 1).workouts.splice(i, 1); return x })}
                                onToggleRest={() => update((x) => { const dd = ensureDay(x.phases[pi].weeks[wi], d + 1); dd.is_rest_day = !dd.is_rest_day; if (dd.is_rest_day) dd.workouts = []; return x })}
                              />
                            )
                          })}
                        </Box>
                      )
                    })}
                  </Box>
                </Box>
                <Box sx={{ p: 1.25 }}>
                  <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => update((x) => { x.phases[pi].weeks.push(emptyWeek(x.phases[pi].weeks.length + 1)); return x })}>{t('training.program.addWeek')}</Button>
                </Box>
              </Paper>
            ))}
            <Button variant="outlined" startIcon={<AddRoundedIcon />} onClick={() => update((x) => { x.phases.push(emptyPhase(`Phase ${x.phases.length + 1}`)); return x })} sx={{ alignSelf: 'flex-start', borderRadius: 999 }}>
              {t('training.program.addPhase')}
            </Button>
          </Stack>
        </Grid>
      </Grid>

      <Menu anchorEl={dayMenu?.el} open={Boolean(dayMenu)} onClose={() => setDayMenu(null)}>
        {dayMenu?.week && [
          <MenuItem key="deload" onClick={() => { update((x) => { const w = x.phases[dayMenu.pi].weeks[dayMenu.wi]; w.deload = !w.deload; return x }); setDayMenu(null) }}>
            <HotelRoundedIcon fontSize="small" sx={{ marginInlineEnd: 1 }} />{t('training.program.toggleDeload')}
          </MenuItem>,
          <MenuItem key="dup" onClick={() => {
            update((x) => {
              const ph = x.phases[dayMenu.pi]
              const src = ph.weeks[dayMenu.wi]
              const copy = { ...structuredClone(src), uid: uid(), id: undefined, days: src.days.map((d) => ({ ...structuredClone(d), uid: uid(), workouts: d.workouts.map((w) => ({ ...w, uid: uid() })) })) }
              ph.weeks.splice(dayMenu.wi + 1, 0, copy)
              return x
            })
            setDayMenu(null)
          }}>
            <ContentCopyRoundedIcon fontSize="small" sx={{ marginInlineEnd: 1 }} />{t('training.program.duplicateWeek')}
          </MenuItem>,
          <MenuItem key="del" disabled={s.phases[dayMenu.pi]?.weeks.length < 2} onClick={() => { update((x) => { x.phases[dayMenu.pi].weeks.splice(dayMenu.wi, 1); return x }); setDayMenu(null) }} sx={{ color: 'error.main' }}>
            <DeleteOutlineRoundedIcon fontSize="small" sx={{ marginInlineEnd: 1 }} />{t('training.program.removeWeek')}
          </MenuItem>,
        ]}
      </Menu>

      {picker && (
        <WorkoutPickerDialog
          admin={admin}
          onClose={() => setPicker(null)}
          onPick={(w) => {
            update((x) => {
              const d = ensureDay(x.phases[picker.pi].weeks[picker.wi], picker.day)
              d.is_rest_day = false
              d.workouts.push({ uid: uid(), workout_id: w.id, workout: { id: w.id, name: w.name, estimated_duration_minutes: w.estimated_duration_minutes, exercise_count: w.exercise_count } })
              return x
            })
            setPicker(null)
          }}
        />
      )}

      <Paper elevation={0} sx={{ position: 'fixed', bottom: 16, insetInlineEnd: 16, zIndex: theme.zIndex.appBar, p: 1.25, borderRadius: 999, border: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.background.paper, 0.9), backdropFilter: 'blur(12px)', boxShadow: theme.shadows[6] }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1 }}>
          <Typography variant="body2" color="text.secondary" noWrap>{t('training.program.summary', { weeks: weeksCount, phases: s.phases.length })}</Typography>
          <Button variant="contained" startIcon={<SaveRoundedIcon />} disabled={save.isPending || !s.name.en} onClick={() => save.mutate(programToApi(s))} sx={{ borderRadius: 999, fontWeight: 800, px: 3 }}>
            {save.isPending ? t('training.session.saving') : t('training.builder.save')}
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}

function DayCell({ day, onAdd, onRemoveWorkout, onToggleRest }) {
  const theme = useTheme()
  const { t } = useTranslation()
  if (day?.is_rest_day) {
    return (
      <Box onClick={onToggleRest} role="button" sx={{ minHeight: 72, borderRadius: 2.5, display: 'grid', placeItems: 'center', cursor: 'pointer', border: `1px dashed ${theme.palette.divider}`, color: 'text.secondary', bgcolor: alpha(theme.palette.text.primary, 0.03) }}>
        <Stack alignItems="center" spacing={0.25}><HotelRoundedIcon fontSize="small" /><Typography variant="caption">{t('training.restDay')}</Typography></Stack>
      </Box>
    )
  }
  return (
    <Box sx={{ minHeight: 72, borderRadius: 2.5, p: 0.5, border: `1px solid ${theme.palette.divider}`, display: 'flex', flexDirection: 'column', gap: 0.5, '&:hover .day-actions': { opacity: 1 } }}>
      {(day?.workouts || []).map((w, i) => (
        <Box key={w.uid} sx={{ position: 'relative', p: 0.75, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.14), borderInlineStart: `3px solid ${theme.palette.primary.main}` }}>
          <Typography variant="caption" fontWeight={800} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.2, paddingInlineEnd: 2 }}>{w.workout?.name}</Typography>
          <IconButton size="small" onClick={() => onRemoveWorkout(i)} sx={{ position: 'absolute', top: 0, insetInlineEnd: 0, p: 0.25 }} aria-label={t('training.builder.remove')}><CloseRoundedIcon sx={{ fontSize: 14 }} /></IconButton>
        </Box>
      ))}
      <Stack className="day-actions" direction="row" justifyContent="center" spacing={0.25} sx={{ mt: 'auto', opacity: day?.workouts?.length ? 0 : 0.7, transition: 'opacity .15s' }}>
        <Tooltip title={t('training.program.addWorkout')}><IconButton size="small" onClick={onAdd}><AddRoundedIcon fontSize="small" /></IconButton></Tooltip>
        {!day?.workouts?.length && <Tooltip title={t('training.program.markRest')}><IconButton size="small" onClick={onToggleRest}><HotelRoundedIcon fontSize="small" /></IconButton></Tooltip>}
      </Stack>
    </Box>
  )
}

function WorkoutPickerDialog({ admin, onClose, onPick }) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search, 300)
  const res = admin ? adminTemplatesApi : coachWorkoutsApi
  const q = useQuery({ queryKey: ['workout-picker', admin, debounced], queryFn: () => res.list({ search: debounced, per_page: 30, filter: { is_template: admin ? undefined : 1 } }), placeholderData: keepPreviousData })
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('training.program.pickWorkout')}</DialogTitle>
      <DialogContent>
        <TextField autoFocus fullWidth size="small" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('training.list.search')} InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }} sx={{ mt: 1 }} />
        {q.isFetching && <LinearProgress sx={{ mt: 1 }} />}
        <List>
          {(q.data?.data || []).map((w) => (
            <ListItemButton key={w.id} onClick={() => onPick(w)} sx={{ borderRadius: 2 }}>
              <ListItemText primary={w.name} secondary={[w.exercise_count && t('training.exercises', { count: w.exercise_count }), w.estimated_duration_minutes && t('training.minutes', { count: w.estimated_duration_minutes }), w.template_category].filter(Boolean).join(' · ')} />
            </ListItemButton>
          ))}
        </List>
        {!q.isLoading && !(q.data?.data || []).length && <Typography color="text.secondary">{t('training.list.emptyTitle')}</Typography>}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>{t('common.cancel', { defaultValue: 'Cancel' })}</Button></DialogActions>
    </Dialog>
  )
}

function RulesCard({ rules, onChange }) {
  const { t } = useTranslation()
  const [menu, setMenu] = useState(null)
  const set = (i, p) => onChange(rules.map((r, j) => (j === i ? { ...r, ...p } : r)))
  return (
    <SectionCard title={t('training.program.rules')} subtitle={t('training.program.rulesHelp')} action={<IconButton size="small" onClick={(e) => setMenu(e.currentTarget)} aria-label={t('training.program.addRule')}><AddRoundedIcon /></IconButton>}>
      <Stack spacing={1.25}>
        {rules.length === 0 && <Typography variant="body2" color="text.secondary">{t('training.program.noRules')}</Typography>}
        {rules.map((r, i) => (
          <Paper key={r.uid} variant="outlined" sx={{ p: 1.25, borderRadius: 2.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography fontWeight={800} sx={{ flex: 1 }}>{t(`training.program.rule.${r.type}`)}</Typography>
              <IconButton size="small" onClick={() => onChange(rules.filter((_, j) => j !== i))}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>{t(`training.program.ruleHelp.${r.type}`)}</Typography>
            <Stack direction="row" spacing={1}>
              {'increase_kg' in r && <TextField size="small" label={t('training.program.increaseKg')} value={r.increase_kg} onChange={(e) => set(i, { increase_kg: Number(e.target.value) || 0 })} sx={{ width: 130 }} />}
              {'max_rpe' in r && <TextField size="small" label={t('training.program.maxRpe')} value={r.max_rpe} onChange={(e) => set(i, { max_rpe: Number(e.target.value) || 0 })} sx={{ width: 110 }} />}
            </Stack>
          </Paper>
        ))}
      </Stack>
      <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {Object.keys(RULE_TYPES).map((type) => (
          <MenuItem key={type} disabled={rules.some((r) => r.type === type)} onClick={() => { onChange([...rules, { uid: uid(), type, ...RULE_TYPES[type] }]); setMenu(null) }}>
            {t(`training.program.rule.${type}`)}
          </MenuItem>
        ))}
      </Menu>
    </SectionCard>
  )
}
