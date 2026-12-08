import { lazyPage } from './lazyPage'
import { gamificationCoachRoutes } from '../features/gamification/routes'
import { messagingCoachRoutes } from '../features/messaging/routes'
import { notificationsCoachRoutes } from '../features/notifications/routes'
import { nutritionCoachRoutes } from '../features/nutrition/routes'
import { coachModuleRoutes } from '../features/admin/routes'
import { trainingCoachRoutes } from '../features/training/routes'
import { exercisesCoachRoutes } from '../features/exercises/routes'
import { progressCoachRoutes } from '../features/progress/routes'

/** Coach portal routes, relative to `/coach`. Same entry shape as adminRoutes.jsx. */
const coachRoutes = [
  { index: true, element: lazyPage(() => import('../features/dashboard/CoachDashboard')) },
  { path: 'account', handle: { crumb: 'nav.account' }, element: lazyPage(() => import('../features/account/AccountSettingsPage')) },
  // Admin module (gyms, people, roles, settings, system) — see features/admin/routes.jsx
  ...coachModuleRoutes,
  ...trainingCoachRoutes,
  ...exercisesCoachRoutes,
  ...progressCoachRoutes,
  ...messagingCoachRoutes,
  ...notificationsCoachRoutes,
  ...nutritionCoachRoutes,
  ...gamificationCoachRoutes,
]

export default coachRoutes
