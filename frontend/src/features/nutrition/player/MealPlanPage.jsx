import { Link as RouterLink } from 'react-router-dom'
import { Stack, Skeleton } from '@mui/material'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../../components'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { playerNutritionApi } from '../api'
import PlanView from '../shared/PlanView'

/** Player: the assigned meal plan(s) as a meals timeline. */
export default function MealPlanPage() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: ['nutrition', 'player-plans'], queryFn: () => playerNutritionApi.mealPlans() })
  const rows = (q.data?.data || []).filter((a) => a.plan)
  return (
    <>
      <PageHeader title={t('nutrition.plan.title')} subtitle={t('nutrition.plan.subtitle')} />
      {q.isLoading ? (
        <Stack spacing={2}><Skeleton variant="rounded" height={200} /><Skeleton variant="rounded" height={140} /><Skeleton variant="rounded" height={140} /></Stack>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : rows.length === 0 ? (
        <EmptyState icon={<RestaurantMenuRoundedIcon />} title={t('nutrition.plan.none')} description={t('nutrition.plan.noneText')} action={{ label: t('nutrition.today.title'), component: RouterLink, to: '/player/nutrition' }} />
      ) : (
        <Stack spacing={4}>{rows.map((a) => <PlanView key={a.id} plan={a.plan} assignment={a} />)}</Stack>
      )}
    </>
  )
}
