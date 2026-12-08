import { lazyPage } from './lazyPage'
import { billingAdminRoutes } from '../features/billing/routes'
import { gamificationAdminRoutes } from '../features/gamification/routes'
import { messagingAdminRoutes } from '../features/messaging/routes'
import { notificationsAdminRoutes } from '../features/notifications/routes'
import { nutritionAdminRoutes } from '../features/nutrition/routes'
import { progressAdminRoutes } from '../features/progress/routes'
import { adminModuleRoutes } from '../features/admin/routes'
import { trainingAdminRoutes } from '../features/training/routes'
import { cmsAdminRoutes } from '../features/cms/routes'
import { exercisesAdminRoutes } from '../features/exercises/routes'

/**
 * Admin portal routes, relative to `/admin`.
 *
 * Entry shape: `{ path?, index?, element, permission?, feature?, handle?: { crumb: 'nav.key' }, children? }`
 *  - `permission` / `feature` are enforced by guards (403 / module-disabled page) AND hide the nav item.
 *  - Registering a route here is what makes the matching nav item (routes/nav/adminNav.js) appear.
 *
 * Feature modules: add your entries below, e.g.
 *   { path: 'gyms', permission: 'gyms.view', handle: { crumb: 'nav.gyms' }, element: lazyPage(() => import('../features/gyms/GymsListPage')) },
 *   { path: 'gyms/:id', permission: 'gyms.view', handle: { crumb: 'common.details' }, element: lazyPage(() => import('../features/gyms/GymDetailPage')) },
 */
const adminRoutes = [
  { index: true, element: lazyPage(() => import('../features/dashboard/AdminDashboard')) },
  { path: 'account', handle: { crumb: 'nav.account' }, element: lazyPage(() => import('../features/account/AccountSettingsPage')) },
  // Admin module (gyms, people, roles, settings, system) — see features/admin/routes.jsx
  ...adminModuleRoutes,
  ...trainingAdminRoutes,
  ...cmsAdminRoutes,
  ...progressAdminRoutes,
  ...exercisesAdminRoutes,
  ...messagingAdminRoutes,
  ...notificationsAdminRoutes,
  ...nutritionAdminRoutes,
  ...gamificationAdminRoutes,
  ...billingAdminRoutes,
]

export default adminRoutes
