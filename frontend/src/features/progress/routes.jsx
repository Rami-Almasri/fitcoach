import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import { registerPlayerProfileTab } from '../admin/players/profileTabs'
import './i18n'

/** Progress & coach-tools routes (spread into the portal route tables). */
const page = (Component, props = {}) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <Component {...props} />
  </Suspense>
)

const AlertsPage = lazy(() => import('./alerts/AlertsPage'))
const ProgressHubPage = lazy(() => import('./ProgressHubPage'))
const FormsListPage = lazy(() => import('./checkins/FormsListPage'))
const FormBuilderPage = lazy(() => import('./checkins/FormBuilderPage'))
const InboxPage = lazy(() => import('./checkins/InboxPage'))
const ReviewPage = lazy(() => import('./checkins/ReviewPage'))
const PlayerCheckInsPage = lazy(() => import('./checkins/PlayerCheckInsPage'))
const CheckInFillPage = lazy(() => import('./checkins/CheckInFillPage'))
const CoachHabitsPage = lazy(() => import('./habits/CoachHabitsPage'))
const PlayerHabitsPage = lazy(() => import('./habits/PlayerHabitsPage'))
const PlayerRecoveryPage = lazy(() => import('./recovery/PlayerRecoveryPage'))
const CalendarPage = lazy(() => import('./calendar/CalendarPage'))
const AdminClassesPage = lazy(() => import('./classes/AdminClassesPage'))
const PlayerClassesPage = lazy(() => import('./classes/PlayerClassesPage'))
const MeasurementTypesPage = lazy(() => import('./measurements/MeasurementTypesPage'))

export const progressCoachRoutes = [
  { path: 'check-ins', permission: 'checkins.view', feature: 'checkins', handle: { crumb: 'nav.checkins' }, element: page(InboxPage) },
  { path: 'check-ins/forms', permission: 'checkins.manage', feature: 'checkins', handle: { crumb: 'progress.checkins.formsTitle' }, element: page(FormsListPage) },
  { path: 'check-ins/forms/new', permission: 'checkins.manage', feature: 'checkins', handle: { crumb: 'progress.checkins.newForm' }, element: page(FormBuilderPage) },
  { path: 'check-ins/forms/:id/edit', permission: 'checkins.manage', feature: 'checkins', handle: { crumb: 'progress.checkins.editForm' }, element: page(FormBuilderPage) },
  { path: 'check-ins/:id', permission: 'checkins.view', feature: 'checkins', handle: { crumb: 'progress.checkins.answers' }, element: page(ReviewPage) },
  { path: 'habits', permission: 'habits.manage', feature: 'habits', handle: { crumb: 'nav.habits' }, element: page(CoachHabitsPage) },
  { path: 'calendar', permission: 'calendar.view', feature: 'calendar', handle: { crumb: 'nav.calendar' }, element: page(CalendarPage, { portal: 'coach' }) },
  { path: 'alerts', permission: 'players.view', handle: { crumb: 'nav.alerts' }, element: page(AlertsPage) },
]

export const progressPlayerRoutes = [
  { path: 'progress', feature: 'progress', handle: { crumb: 'nav.progress' }, element: page(ProgressHubPage) },
  { path: 'check-ins', feature: 'checkins', handle: { crumb: 'nav.checkins' }, element: page(PlayerCheckInsPage) },
  { path: 'check-ins/:id', feature: 'checkins', handle: { crumb: 'progress.checkins.fill' }, element: page(CheckInFillPage) },
  { path: 'habits', feature: 'habits', handle: { crumb: 'nav.habits' }, element: page(PlayerHabitsPage) },
  { path: 'recovery', feature: 'recovery', handle: { crumb: 'progress.recovery.title' }, element: page(PlayerRecoveryPage) },
  { path: 'calendar', feature: 'calendar', handle: { crumb: 'nav.calendar' }, element: page(CalendarPage, { portal: 'player' }) },
  { path: 'classes', feature: 'classes', handle: { crumb: 'progress.classes.playerTitle' }, element: page(PlayerClassesPage) },
  { path: 'goals', feature: 'progress', handle: { crumb: 'progress.hub.goals' }, element: page(ProgressHubPage, { initialTab: 'goals' }) },
]

export const progressAdminRoutes = [
  { path: 'classes', permission: 'classes.manage', feature: 'classes', handle: { crumb: 'progress.classes.adminTitle' }, element: page(AdminClassesPage) },
  { path: 'measurement-types', permission: 'lookups.manage', handle: { crumb: 'progress.types.title' }, element: page(MeasurementTypesPage) },
]

// Coach-only tabs on the shared player profile.
registerPlayerProfileTab({
  key: 'measurements', labelKey: 'progress.tabs.measurements', feature: 'progress', permission: 'progress.view', portals: ['coach'], order: 61,
  component: lazy(() => import('./coach/PlayerMeasurementsTab')),
})
registerPlayerProfileTab({
  key: 'photos', labelKey: 'progress.tabs.photos', feature: 'progress', permission: 'photos.view', portals: ['coach'], order: 62,
  component: lazy(() => import('./coach/PlayerPhotosTab')),
})
registerPlayerProfileTab({
  key: 'habits', labelKey: 'nav.habits', feature: 'habits', permission: 'progress.view', portals: ['coach'], order: 63,
  component: lazy(() => import('./coach/PlayerHabitsTab')),
})
registerPlayerProfileTab({
  key: 'recovery', labelKey: 'progress.recovery.title', feature: 'recovery', permission: 'progress.view', portals: ['coach'], order: 64,
  component: lazy(() => import('./coach/PlayerRecoveryTab')),
})
registerPlayerProfileTab({
  key: 'check-ins', labelKey: 'nav.checkins', feature: 'checkins', permission: 'checkins.view', portals: ['coach'], order: 65,
  component: lazy(() => import('./coach/PlayerCheckInsTab')),
})
