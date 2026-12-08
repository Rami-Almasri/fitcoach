import { lazyPage } from './lazyPage'
import { billingPlayerRoutes } from '../features/billing/routes'
import { gamificationPlayerRoutes } from '../features/gamification/routes'
import { messagingPlayerRoutes } from '../features/messaging/routes'
import { notificationsPlayerRoutes } from '../features/notifications/routes'
import { nutritionPlayerRoutes } from '../features/nutrition/routes'
import { progressPlayerRoutes } from '../features/progress/routes'
import { exercisesPlayerRoutes } from '../features/exercises/routes'

/** Player portal routes, relative to `/player`. Same entry shape as adminRoutes.jsx. */
const playerRoutes = [
  { index: true, element: lazyPage(() => import('../features/dashboard/PlayerDashboard')) },
  // Training
  { path: 'workouts', permission: 'training.log', feature: 'training', handle: { crumb: 'nav.workouts' }, element: lazyPage(() => import('../features/training/player/WorkoutsPage')) },
  { path: 'workouts/logs/:logId', permission: 'training.log', feature: 'training', handle: { crumb: 'nav.history' }, element: lazyPage(() => import('../features/training/player/LogDetailPage')) },
  { path: 'workout/:scheduledWorkoutId', permission: 'training.log', feature: 'training', element: lazyPage(() => import('../features/training/player/WorkoutSessionPage')) },
  { path: 'history', permission: 'training.log', feature: 'training', handle: { crumb: 'nav.history' }, element: lazyPage(() => import('../features/training/player/HistoryPage')) },
  { path: 'prs', permission: 'training.log', feature: 'training', handle: { crumb: 'nav.workouts' }, element: lazyPage(() => import('../features/training/player/PersonalRecordsPage')) },
  { path: 'exercises/:exerciseId/history', permission: 'training.log', feature: 'training', handle: { crumb: 'nav.history' }, element: lazyPage(() => import('../features/training/player/ExerciseHistoryPage')) },
  // Exercise library & muscle map — see features/exercises/routes.jsx
  ...exercisesPlayerRoutes,
  ...progressPlayerRoutes,
  { path: 'account', handle: { crumb: 'nav.profile' }, element: lazyPage(() => import('../features/account/AccountSettingsPage')) },
  ...messagingPlayerRoutes,
  ...notificationsPlayerRoutes,
  ...nutritionPlayerRoutes,
  ...gamificationPlayerRoutes,
  ...billingPlayerRoutes,
]

export default playerRoutes
