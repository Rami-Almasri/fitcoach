import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import { registerPlayerProfileTab } from '../admin/players/profileTabs'
import './i18n'

/** Training module routes (spread into the portal route tables). */
const WorkoutListPage = lazy(() => import('./coach/WorkoutListPage'))
const WorkoutBuilderPage = lazy(() => import('./coach/WorkoutBuilderPage'))
const ProgramListPage = lazy(() => import('./coach/ProgramListPage'))
const ProgramBuilderPage = lazy(() => import('./coach/ProgramBuilderPage'))
const ProgramDetailPage = lazy(() => import('./coach/ProgramDetailPage'))

const programRoutes = (admin) => [
  { path: 'programs', permission: 'programs.view', feature: 'programs', handle: { crumb: 'nav.programs' }, element: page(ProgramListPage, { admin }) },
  { path: 'programs/new', permission: 'programs.create', feature: 'programs', handle: { crumb: 'training.program.new' }, element: page(ProgramBuilderPage, { admin }) },
  { path: 'programs/:id', permission: 'programs.view', feature: 'programs', handle: { crumb: 'nav.programs' }, element: page(ProgramDetailPage, { admin }) },
  { path: 'programs/:id/edit', permission: 'programs.update', feature: 'programs', handle: { crumb: 'training.program.edit' }, element: page(ProgramBuilderPage, { admin }) },
]

const page = (Component, props = {}) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <Component {...props} />
  </Suspense>
)

export const trainingCoachRoutes = [
  { path: 'workouts', permission: 'workouts.view', feature: 'training', handle: { crumb: 'nav.workouts' }, element: page(WorkoutListPage) },
  { path: 'workouts/new', permission: 'workouts.create', feature: 'training', handle: { crumb: 'training.builder.newTitle' }, element: page(WorkoutBuilderPage) },
  { path: 'workouts/:id/edit', permission: 'workouts.update', feature: 'training', handle: { crumb: 'training.builder.editTitle' }, element: page(WorkoutBuilderPage) },
  ...programRoutes(false),
]

export const trainingAdminRoutes = [
  { path: 'workout-templates', permission: 'workouts.view', feature: 'training', handle: { crumb: 'nav.workoutTemplates' }, element: page(WorkoutListPage, { admin: true }) },
  { path: 'workout-templates/new', permission: 'workouts.create', feature: 'training', handle: { crumb: 'training.builder.newTemplate' }, element: page(WorkoutBuilderPage, { admin: true }) },
  { path: 'workout-templates/:id/edit', permission: 'workouts.update', feature: 'training', handle: { crumb: 'training.builder.editTitle' }, element: page(WorkoutBuilderPage, { admin: true }) },
  ...programRoutes(true),
]

// Coach-only "Training" tab on the shared player profile (admin portal has no player training endpoint).
registerPlayerProfileTab({
  key: 'training',
  labelKey: 'training.tab',
  feature: 'training',
  permission: 'progress.view',
  portals: ['coach'],
  order: 60,
  component: lazy(() => import('./coach/PlayerTrainingTab')),
})
