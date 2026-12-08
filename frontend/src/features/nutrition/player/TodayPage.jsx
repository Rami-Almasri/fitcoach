import { useState } from 'react'
import { Box, Button, Grid2 as Grid, Skeleton, Stack } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { PageHeader } from '../../../components'
import ErrorState from '../../../components/feedback/ErrorState'
import { playerNutritionApi } from '../api'
import { shiftDate } from '../lib'
import AddFoodDialog from './AddFoodDialog'
import AdherenceChart from './AdherenceChart'
import DayNavigator from './DayNavigator'
import MacroHero from './MacroHero'
import MealSection from './MealSection'
import WaterTracker from './WaterTracker'

/** Player nutrition "Today": macro dashboard, meals by slot, water, weekly adherence. */
export default function TodayPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [date, setDate] = useState(null)
  const [todayStr, setTodayStr] = useState(null)
  const [dialog, setDialog] = useState(null) // { slot, item }

  const q = useQuery({
    queryKey: ['nutrition', 'today', date || 'now'],
    queryFn: async () => {
      const d = await playerNutritionApi.today(date || undefined)
      if (!date) setTodayStr(d.date)
      return d
    },
    placeholderData: keepPreviousData,
  })
  const data = q.data
  const current = data?.date
  const today = todayStr || (!date ? current : null)
  const summary = useQuery({
    queryKey: ['nutrition', 'summary', current],
    queryFn: () => playerNutritionApi.summary({ from: shiftDate(current, -6), to: current }),
    enabled: Boolean(current),
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['nutrition', 'today'] })
    qc.invalidateQueries({ queryKey: ['nutrition', 'summary'] })
  }
  const remove = useMutation({ mutationFn: (id) => playerNutritionApi.removeLog(id), onSuccess: () => { toast.success(t('nutrition.today.removed')); refresh() }, onError: (e) => toast.error(e) })
  const onDelete = async (item) => {
    if (await confirm({ title: t('nutrition.today.removeTitle'), description: item.name || item.custom_name, destructive: true, confirmText: t('common.delete') })) remove.mutate(item.id)
  }

  if (q.isLoading) {
    return (
      <>
        <PageHeader title={t('nutrition.today.title')} subtitle={t('nutrition.today.subtitle')} />
        <Skeleton variant="rounded" height={260} sx={{ mb: 2 }} />
        <Grid container spacing={2}>{[0, 1, 2, 3].map((i) => <Grid key={i} size={{ xs: 12, md: 6 }}><Skeleton variant="rounded" height={150} /></Grid>)}</Grid>
      </>
    )
  }
  if (q.isError && !data) {
    return (
      <>
        <PageHeader title={t('nutrition.today.title')} />
        <ErrorState error={q.error} onRetry={q.refetch} />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={t('nutrition.today.title')} subtitle={t('nutrition.today.subtitle')}
        actions={
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <DayNavigator date={current} today={today} onChange={setDate} />
            <Button variant="outlined" color="inherit" component={RouterLink} to="/player/meal-plans">{t('nutrition.today.myPlan')}</Button>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ slot: 'breakfast' })}>{t('nutrition.today.addFood')}</Button>
          </Stack>
        }
      />
      <Box sx={{ opacity: q.isPlaceholderData ? 0.6 : 1, transition: 'opacity .2s' }}>
        <MacroHero data={data} />
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={2}>
              {data.meals.map((m) => <MealSection key={m.slot} meal={m} onAdd={(slot) => setDialog({ slot })} onEdit={(item) => setDialog({ slot: item.meal_slot, item })} onDelete={onDelete} />)}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={2}>
              <WaterTracker water={data.water} date={current} />
              <AdherenceChart summary={summary.data} loading={summary.isLoading} error={summary.error} onRetry={summary.refetch} />
            </Stack>
          </Grid>
        </Grid>
      </Box>
      {dialog && (
        <AddFoodDialog
          key={dialog.item?.id || `new-${dialog.slot}`} open date={current} slot={dialog.slot} item={dialog.item}
          onClose={() => setDialog(null)} onSaved={() => { setDialog(null); refresh() }}
        />
      )}
    </>
  )
}
