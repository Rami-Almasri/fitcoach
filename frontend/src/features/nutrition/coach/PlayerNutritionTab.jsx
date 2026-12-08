import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, Skeleton, Stack, TextField, Typography } from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import useFormat from '../../../hooks/useFormat'
import { coachPlayerNutritionApi } from '../api'
import { shiftDate } from '../lib'
import AdherenceChart from '../player/AdherenceChart'
import DayNavigator from '../player/DayNavigator'
import MacroHero from '../player/MacroHero'
import MealSection from '../player/MealSection'
import PlanView from '../shared/PlanView'

const FIELDS = [['calories', 'nutrition.kcal', 1], ['protein_g', 'nutrition.macro.protein', 'any'], ['carbs_g', 'nutrition.macro.carbs', 'any'], ['fat_g', 'nutrition.macro.fat', 'any'], ['water_ml', 'nutrition.water.targetMl', 50]]

function TargetDialog({ playerId, current, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [v, setV] = useState({ calories: current?.calories ?? '', protein_g: current?.protein_g ?? '', carbs_g: current?.carbs_g ?? '', fat_g: current?.fat_g ?? '', water_ml: current?.water_ml ?? '', effective_from: '', notes: '' })
  const [errors, setErrors] = useState({})
  const save = useMutation({
    mutationFn: () => {
      const n = (x) => (x === '' ? null : Number(x))
      return coachPlayerNutritionApi.setTarget(playerId, { calories: n(v.calories), protein_g: n(v.protein_g), carbs_g: n(v.carbs_g), fat_g: n(v.fat_g), water_ml: n(v.water_ml), effective_from: v.effective_from || undefined, notes: v.notes || undefined })
    },
    onSuccess: () => { toast.success(t('nutrition.target.saved')); onSaved() },
    onError: (e) => { setErrors(e?.errors || {}); toast.error(e) },
  })
  // Suggest kcal from macros (4/4/9) as a convenience.
  const suggested = Math.round((Number(v.protein_g) || 0) * 4 + (Number(v.carbs_g) || 0) * 4 + (Number(v.fat_g) || 0) * 9)
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="target-title">
      <DialogTitle id="target-title">{t('nutrition.target.set')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {FIELDS.map(([k, label, step]) => (
            <TextField key={k} type="number" size="small" label={t(label)} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} error={Boolean(errors[k])} helperText={errors[k]?.[0] || (k === 'calories' && suggested > 0 ? t('nutrition.target.fromMacros', { value: suggested }) : undefined)} slotProps={{ htmlInput: { min: 0, step } }} />
          ))}
          <TextField type="date" size="small" label={t('nutrition.target.effectiveFrom')} value={v.effective_from} onChange={(e) => setV({ ...v, effective_from: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} helperText={t('nutrition.target.effectiveHint')} error={Boolean(errors.effective_from)} />
          <TextField size="small" label={t('nutrition.target.notes')} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} multiline minRows={2} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
      </DialogActions>
    </Dialog>
  )
}

/** Player profile tab (coach/admin): targets + history, assigned plan, day viewer, adherence. */
export default function PlayerNutritionTab({ player }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { formatDate, formatNumber } = useFormat()
  const [dialog, setDialog] = useState(false)
  const [date, setDate] = useState(null)
  const [today, setToday] = useState(null)

  const targets = useQuery({ queryKey: ['coach', 'player-nutrition', player.id, 'targets'], queryFn: () => coachPlayerNutritionApi.targets(player.id) })
  const plans = useQuery({ queryKey: ['coach', 'player-nutrition', player.id, 'plans'], queryFn: () => coachPlayerNutritionApi.mealPlans(player.id) })
  const day = useQuery({
    queryKey: ['coach', 'player-nutrition', player.id, 'day', date || 'now'],
    queryFn: async () => { const d = await coachPlayerNutritionApi.day(player.id, date || undefined); if (!date) setToday(d.date); return d },
    placeholderData: keepPreviousData,
  })
  const current = day.data?.date
  const summary = useQuery({ queryKey: ['coach', 'player-nutrition', player.id, 'summary', current], queryFn: () => coachPlayerNutritionApi.summary(player.id, { from: shiftDate(current, -13), to: current }), enabled: Boolean(current) })
  const activePlan = (plans.data?.data || []).find((a) => a.active && a.plan)
  const cur = targets.data?.current

  return (
    <Stack spacing={2.5}>
      <SectionCard
        title={t('nutrition.target.title')} subtitle={t('nutrition.target.subtitle')}
        action={<Button size="small" variant="contained" startIcon={<EditRoundedIcon />} onClick={() => setDialog(true)}>{t('nutrition.target.set')}</Button>}
      >
        {targets.isLoading ? <Skeleton variant="rounded" height={80} /> : targets.isError ? <ErrorState compact error={targets.error} onRetry={targets.refetch} /> : (
          <>
            {cur ? (
              <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                {[['calories', cur.calories, t('nutrition.kcal')], ['protein', cur.protein_g, 'g'], ['carbs', cur.carbs_g, 'g'], ['fat', cur.fat_g, 'g'], ['water', cur.water_ml, 'ml']].map(([k, v, u]) => (
                  <Box key={k}><Typography className="fc-num" sx={{ fontSize: 22, fontWeight: 800 }}>{v != null ? formatNumber(v) : '—'} <Typography component="span" variant="caption" color="text.secondary">{u}</Typography></Typography><Typography variant="caption" color="text.secondary">{k === 'water' ? t('nutrition.water.title') : t(k === 'calories' ? 'nutrition.calories' : `nutrition.macro.${k}`)}</Typography></Box>
                ))}
              </Stack>
            ) : <EmptyState compact title={t('nutrition.target.none')} description={t('nutrition.target.noneText')} action={{ label: t('nutrition.target.set'), onClick: () => setDialog(true) }} />}
            {(targets.data?.data || []).length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{t('nutrition.target.history')}</Typography>
                {targets.data.data.map((r) => (
                  <Stack key={r.id} direction="row" spacing={2} alignItems="center" sx={{ py: 0.75, borderTop: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="body2" sx={{ width: 110, fontWeight: 600 }}>{formatDate(r.effective_from)}</Typography>
                    <Typography variant="body2" className="fc-num" sx={{ flex: 1 }}>{formatNumber(r.calories)} {t('nutrition.kcal')} · {t('nutrition.macro.proteinShort')} {formatNumber(r.protein_g)} · {t('nutrition.macro.carbsShort')} {formatNumber(r.carbs_g)} · {t('nutrition.macro.fatShort')} {formatNumber(r.fat_g)}</Typography>
                    <Typography variant="caption" color="text.secondary">{r.set_by?.name}</Typography>
                  </Stack>
                ))}
              </Box>
            )}
          </>
        )}
      </SectionCard>

      <SectionCard title={t('nutrition.plan.assigned')}>
        {plans.isLoading ? <Skeleton variant="rounded" height={120} /> : plans.isError ? <ErrorState compact error={plans.error} onRetry={plans.refetch} /> : activePlan ? <PlanView plan={activePlan.plan} assignment={activePlan} /> : <EmptyState compact title={t('nutrition.plan.noneCoach')} description={t('nutrition.plan.noneCoachText')} />}
      </SectionCard>

      <SectionCard title={t('nutrition.coach.dayLog')} action={current && <DayNavigator date={current} today={today} onChange={setDate} />}>
        {day.isLoading ? <Skeleton variant="rounded" height={220} /> : day.isError ? <ErrorState compact error={day.error} onRetry={day.refetch} /> : (
          <Stack spacing={2} sx={{ opacity: day.isPlaceholderData ? 0.6 : 1 }}>
            <MacroHero data={day.data} />
            <Grid container spacing={2}>{day.data.meals.map((m) => <Grid key={m.slot} size={{ xs: 12, md: 6 }}><MealSection meal={m} readOnly /></Grid>)}</Grid>
          </Stack>
        )}
      </SectionCard>

      <AdherenceChart summary={summary.data} loading={summary.isLoading} error={summary.error} onRetry={summary.refetch} />
      {dialog && <TargetDialog playerId={player.id} current={cur} onClose={() => setDialog(false)} onSaved={() => { setDialog(false); qc.invalidateQueries({ queryKey: ['coach', 'player-nutrition', player.id] }) }} />}
    </Stack>
  )
}
