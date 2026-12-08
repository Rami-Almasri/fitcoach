import { useEffect, useMemo, useState } from 'react'
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, IconButton, MenuItem, Skeleton, Stack, Switch, TextField, Tooltip, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import { PageHeader, SectionCard } from '../../../components'
import ErrorState from '../../../components/feedback/ErrorState'
import { useUnsavedChangesGuard } from '../../../components/form'
import useFormat from '../../../hooks/useFormat'
import { foodsApi, mealPlansApi } from '../api'
import { macrosFor, round1, useMacroColors } from '../lib'
import FoodSearch, { useServingUnits } from '../shared/FoodSearch'
import MacroChips from '../shared/MacroChips'
import MacroSplit from '../shared/MacroSplit'

let seq = 0
const key = () => `k${(seq += 1)}`
const emptyMeal = (name = '') => ({ key: key(), name, time_of_day: '', notes: '', items: [] })

function toState(plan, foods) {
  return {
    name: plan.name || '', description: plan.description || '', goal: plan.goal || '', status: plan.status || 'draft', is_template: Boolean(plan.is_template),
    meals: (plan.meals || []).map((m) => ({
      key: key(), name: m.name, time_of_day: m.time_of_day || '', notes: m.notes || '',
      items: (m.items || []).map((i) => ({ key: key(), food: foods[i.food_item_id], food_item_id: i.food_item_id, quantity: i.quantity, serving_unit_id: i.serving_unit_id || i.serving_unit?.id || '', notes: i.notes || '', snapshot: i })),
    })),
  }
}

function ItemRow({ item, units, onChange, onRemove }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const unit = units.find((u) => u.id === Number(item.serving_unit_id))
  const m = item.food ? macrosFor(item.food, item.quantity, unit) : null
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} sx={{ py: 1, '&:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 600 }}>{item.food?.name || item.snapshot?.food?.name}</Typography>
        {m ? <MacroChips item={m} /> : <Typography variant="caption" color="error">{t('nutrition.unitIncompatible')}</Typography>}
      </Box>
      <Stack direction="row" spacing={1} alignItems="center">
        <TextField size="small" type="number" value={item.quantity} onChange={(e) => onChange({ quantity: e.target.value })} error={!(Number(item.quantity) > 0)} sx={{ width: 90 }} slotProps={{ htmlInput: { min: 0, step: 'any', 'aria-label': t('nutrition.quantity') } }} />
        <TextField select size="small" value={item.serving_unit_id} onChange={(e) => onChange({ serving_unit_id: e.target.value })} sx={{ width: 120 }} slotProps={{ htmlInput: { 'aria-label': t('nutrition.unit') } }}>
          {units.map((u) => <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>)}
        </TextField>
        <Typography className="fc-num" sx={{ width: 64, textAlign: 'end', fontWeight: 700 }}>{m ? formatNumber(m.calories) : '—'}</Typography>
        <IconButton size="small" onClick={onRemove} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
      </Stack>
    </Stack>
  )
}

export default function MealPlanBuilderPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatNumber } = useFormat()
  const colors = useMacroColors()
  const units = useServingUnits().data?.data || []
  const [form, setForm] = useState(editing ? null : { name: '', description: '', goal: '', status: 'draft', is_template: false, meals: [emptyMeal()] })
  const [dirty, setDirty] = useState(false)
  const [pickFor, setPickFor] = useState(null) // meal key
  const [errors, setErrors] = useState({})

  const load = useQuery({
    queryKey: ['coach', 'meal-plan', id],
    enabled: editing,
    queryFn: async () => {
      const plan = await mealPlansApi.get(id)
      const ids = [...new Set((plan.meals || []).flatMap((m) => m.items.map((i) => i.food_item_id)))]
      const foods = {}
      await Promise.all(ids.map((fid) => foodsApi.get(fid).then((f) => { foods[fid] = f }).catch(() => null)))
      return { plan, foods }
    },
  })
  useEffect(() => { if (load.data && !form) setForm(toState(load.data.plan, load.data.foods)) }, [load.data, form])
  useUnsavedChangesGuard(dirty)

  const patch = (p) => { setForm((f) => ({ ...f, ...p })); setDirty(true) }
  const patchMeal = (k, p) => patch({ meals: form.meals.map((m) => (m.key === k ? { ...m, ...p } : m)) })
  const moveMeal = (i, d) => { const a = [...form.meals]; const [m] = a.splice(i, 1); a.splice(i + d, 0, m); patch({ meals: a }) }

  const addFood = (food) => {
    patchMeal(pickFor, { items: [...form.meals.find((m) => m.key === pickFor).items, { key: key(), food, food_item_id: food.id, quantity: food.serving_size, serving_unit_id: food.serving_unit?.id || food.serving_unit_id, notes: '' }] })
    setPickFor(null)
  }

  const totals = useMemo(() => {
    const t0 = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    form?.meals.forEach((m) => m.items.forEach((i) => {
      const mm = i.food ? macrosFor(i.food, i.quantity, units.find((u) => u.id === Number(i.serving_unit_id))) : null
      if (mm) { t0.calories += mm.calories; t0.protein_g += mm.protein_g; t0.carbs_g += mm.carbs_g; t0.fat_g += mm.fat_g }
    }))
    return t0
  }, [form, units])

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(), description: form.description || null, goal: form.goal.trim() || null, status: form.status, is_template: form.is_template,
        meals: form.meals.map((m) => ({
          name: m.name.trim(), time_of_day: m.time_of_day || null, notes: m.notes || null,
          items: m.items.map((i) => ({ food_item_id: i.food_item_id, quantity: Number(i.quantity), serving_unit_id: i.serving_unit_id ? Number(i.serving_unit_id) : null, notes: i.notes || null })),
        })),
      }
      return editing ? mealPlansApi.update(id, payload) : mealPlansApi.create(payload)
    },
    onSuccess: () => {
      setDirty(false)
      toast.success(t('nutrition.coach.saved'))
      qc.invalidateQueries({ queryKey: ['coach', 'meal-plans'] })
      qc.invalidateQueries({ queryKey: ['coach', 'meal-plan', id] })
      setTimeout(() => navigate('/coach/nutrition'), 0)
    },
    onError: (e) => { setErrors(e?.errors || {}); toast.error(e) },
  })

  const title = editing ? t('nutrition.coach.edit') : t('nutrition.coach.new')
  if (editing && load.isError) return <><PageHeader title={title} /><ErrorState error={load.error} onRetry={load.refetch} /></>
  if (!form) return <><PageHeader title={title} /><Skeleton variant="rounded" height={320} /></>

  const valid = form.name.trim() && form.meals.length > 0 && form.meals.every((m) => m.name.trim() && m.items.every((i) => Number(i.quantity) > 0))
  const err = (k) => errors[k]?.[0]

  return (
    <>
      <PageHeader
        title={title} subtitle={t('nutrition.coach.builderSubtitle')}
        actions={<Stack direction="row" spacing={1}><Button color="inherit" onClick={() => navigate('/coach/nutrition')}>{t('common.cancel')}</Button><Button variant="contained" disabled={!valid || save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button></Stack>}
      />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2.5}>
            <SectionCard title={t('nutrition.coach.details')}>
              <Stack spacing={2}>
                <TextField label={t('nutrition.coach.name')} value={form.name} onChange={(e) => patch({ name: e.target.value })} required error={Boolean(err('name'))} helperText={err('name')} slotProps={{ htmlInput: { maxLength: 150 } }} />
                <TextField label={t('nutrition.coach.description')} value={form.description} onChange={(e) => patch({ description: e.target.value })} multiline minRows={2} />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField label={t('nutrition.coach.goal')} value={form.goal} onChange={(e) => patch({ goal: e.target.value })} sx={{ flex: 1 }} helperText={t('nutrition.coach.goalHint')} />
                  <TextField select label={t('common.status')} value={form.status} onChange={(e) => patch({ status: e.target.value })} sx={{ flex: 1 }}>
                    {['draft', 'active', 'archived'].map((s) => <MenuItem key={s} value={s}>{t(`nutrition.coach.status.${s}`)}</MenuItem>)}
                  </TextField>
                </Stack>
                <FormControlLabel control={<Switch checked={form.is_template} onChange={(e) => patch({ is_template: e.target.checked })} />} label={t('nutrition.coach.isTemplate')} />
              </Stack>
            </SectionCard>

            {form.meals.map((meal, mi) => {
              const mt = meal.items.reduce((a, i) => {
                const mm = i.food ? macrosFor(i.food, i.quantity, units.find((u) => u.id === Number(i.serving_unit_id))) : null
                return mm ? { calories: a.calories + mm.calories, protein_g: a.protein_g + mm.protein_g, carbs_g: a.carbs_g + mm.carbs_g, fat_g: a.fat_g + mm.fat_g } : a
              }, { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 })
              return (
                <SectionCard
                  key={meal.key} title={meal.name || t('nutrition.coach.mealN', { n: mi + 1 })} subtitle={`${formatNumber(Math.round(mt.calories))} ${t('nutrition.kcal')}`}
                  action={
                    <Stack direction="row">
                      <IconButton size="small" disabled={mi === 0} onClick={() => moveMeal(mi, -1)} aria-label={t('nutrition.coach.moveUp')}><ArrowUpwardRoundedIcon fontSize="small" /></IconButton>
                      <IconButton size="small" disabled={mi === form.meals.length - 1} onClick={() => moveMeal(mi, 1)} aria-label={t('nutrition.coach.moveDown')}><ArrowDownwardRoundedIcon fontSize="small" /></IconButton>
                      <Tooltip title={t('nutrition.coach.removeMeal')}><IconButton size="small" color="error" onClick={() => patch({ meals: form.meals.filter((m) => m.key !== meal.key) })} aria-label={t('nutrition.coach.removeMeal')}><CloseRoundedIcon fontSize="small" /></IconButton></Tooltip>
                    </Stack>
                  }
                >
                  <Stack spacing={1.5}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                      <TextField size="small" label={t('nutrition.coach.mealName')} value={meal.name} onChange={(e) => patchMeal(meal.key, { name: e.target.value })} required sx={{ flex: 2 }} error={Boolean(err(`meals.${mi}.name`))} helperText={err(`meals.${mi}.name`)} />
                      <TextField size="small" type="time" label={t('nutrition.coach.time')} value={meal.time_of_day} onChange={(e) => patchMeal(meal.key, { time_of_day: e.target.value })} sx={{ flex: 1 }} slotProps={{ inputLabel: { shrink: true } }} />
                    </Stack>
                    <TextField size="small" label={t('nutrition.coach.mealNotes')} value={meal.notes} onChange={(e) => patchMeal(meal.key, { notes: e.target.value })} />
                    <Box>
                      {meal.items.map((it) => (
                        <ItemRow key={it.key} item={it} units={units} onChange={(p) => patchMeal(meal.key, { items: meal.items.map((x) => (x.key === it.key ? { ...x, ...p } : x)) })} onRemove={() => patchMeal(meal.key, { items: meal.items.filter((x) => x.key !== it.key) })} />
                      ))}
                    </Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => setPickFor(meal.key)}>{t('nutrition.coach.addFood')}</Button>
                      {meal.items.length > 0 && <MacroChips item={mt} />}
                    </Stack>
                  </Stack>
                </SectionCard>
              )
            })}
            <Button variant="outlined" startIcon={<AddRoundedIcon />} onClick={() => patch({ meals: [...form.meals, emptyMeal()] })} disabled={form.meals.length >= 12} sx={{ alignSelf: 'flex-start' }}>{t('nutrition.coach.addMeal')}</Button>
            {errors.meals && <Alert severity="error">{errors.meals[0]}</Alert>}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <SectionCard title={t('nutrition.coach.planTotals')} variant="accent">
              <Typography className="fc-num" sx={{ fontSize: 36, fontWeight: 800, color: colors.calories, lineHeight: 1 }}>{formatNumber(Math.round(totals.calories))} <Typography component="span" color="text.secondary" sx={{ fontSize: 14 }}>{t('nutrition.kcal')}</Typography></Typography>
              <Stack direction="row" spacing={2} sx={{ my: 1.5 }}>
                {[['protein', totals.protein_g, colors.protein], ['carbs', totals.carbs_g, colors.carbs], ['fat', totals.fat_g, colors.fat]].map(([k, v, c]) => (
                  <Box key={k}><Typography className="fc-num" sx={{ fontWeight: 800, color: c, fontSize: 20 }}>{formatNumber(round1(v))} g</Typography><Typography variant="caption" color="text.secondary">{t(`nutrition.macro.${k}`)}</Typography></Box>
                ))}
              </Stack>
              <MacroSplit totals={totals} size={130} />
            </SectionCard>
          </Box>
        </Grid>
      </Grid>

      <Dialog open={Boolean(pickFor)} onClose={() => setPickFor(null)} fullWidth maxWidth="sm" aria-labelledby="pickfood-title">
        <DialogTitle id="pickfood-title">{t('nutrition.coach.addFood')}</DialogTitle>
        <DialogContent><Box sx={{ pt: 0.5 }}><FoodSearch onPick={addFood} /></Box></DialogContent>
      </Dialog>
    </>
  )
}
