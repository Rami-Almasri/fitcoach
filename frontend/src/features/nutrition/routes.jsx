import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import { registerPlayerProfileTab } from '../admin/players/profileTabs'
import './i18n'

const TodayPage = lazy(() => import('./player/TodayPage'))
const MealPlanPage = lazy(() => import('./player/MealPlanPage'))
const MealPlansListPage = lazy(() => import('./coach/MealPlansListPage'))
const MealPlanBuilderPage = lazy(() => import('./coach/MealPlanBuilderPage'))
const FoodsPage = lazy(() => import('./admin/FoodsPage'))
const FoodFormPage = lazy(() => import('./admin/FoodFormPage'))
const FoodCategoriesPage = lazy(() => import('./admin/FoodCategoriesPage'))
const ServingUnitsPage = lazy(() => import('./admin/ServingUnitsPage'))

const page = (C) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <C />
  </Suspense>
)

const F = 'nutrition'

export const nutritionPlayerRoutes = [
  { path: 'nutrition', feature: F, handle: { crumb: 'nav.nutrition' }, element: page(TodayPage) },
  { path: 'meal-plans', feature: F, handle: { crumb: 'nutrition.plan.title' }, element: page(MealPlanPage) },
]

export const nutritionCoachRoutes = [
  { path: 'nutrition', permission: 'nutrition.manage', feature: F, handle: { crumb: 'nav.nutrition' }, element: page(MealPlansListPage) },
  { path: 'nutrition/meal-plans', permission: 'nutrition.manage', feature: F, handle: { crumb: 'nav.nutrition' }, element: page(MealPlansListPage) },
  { path: 'nutrition/meal-plans/new', permission: 'nutrition.manage', feature: F, handle: { crumb: 'nutrition.coach.new' }, element: page(MealPlanBuilderPage) },
  { path: 'nutrition/meal-plans/:id/edit', permission: 'nutrition.manage', feature: F, handle: { crumb: 'nutrition.coach.edit' }, element: page(MealPlanBuilderPage) },
]

export const nutritionAdminRoutes = [
  { path: 'foods', permission: 'foods.manage', feature: F, handle: { crumb: 'nutrition.admin.foodsTitle' }, element: page(FoodsPage) },
  { path: 'foods/new', permission: 'foods.manage', feature: F, handle: { crumb: 'nutrition.admin.newFood' }, element: page(FoodFormPage) },
  { path: 'foods/:id/edit', permission: 'foods.manage', feature: F, handle: { crumb: 'nutrition.admin.editFood' }, element: page(FoodFormPage) },
  { path: 'food-categories', permission: 'foods.manage', feature: F, handle: { crumb: 'nutrition.admin.categoriesTitle' }, element: page(FoodCategoriesPage) },
  { path: 'serving-units', permission: 'foods.manage', feature: F, handle: { crumb: 'nutrition.admin.unitsTitle' }, element: page(ServingUnitsPage) },
]

registerPlayerProfileTab({
  key: 'nutrition', labelKey: 'nutrition.tab', feature: F, permission: 'nutrition.manage', order: 70,
  component: lazy(() => import('./coach/PlayerNutritionTab')),
})
