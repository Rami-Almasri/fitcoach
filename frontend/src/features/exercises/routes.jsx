import { Navigate } from 'react-router-dom'
import { lazyPage } from '../../routes/lazyPage'
import './i18n'

/**
 * Exercise library route entries, spread into the portal route tables (routes/*Routes.jsx).
 * Paths match routes/nav/*.js so the existing nav items light up.
 */
const Explorer = () => import('./pages/MuscleExplorerPage')
const Library = () => import('./pages/ExerciseLibraryPage')
const Detail = () => import('./pages/ExerciseDetailPage')

export const exercisesPlayerRoutes = [
  { path: 'muscle-map', permission: 'exercises.view', handle: { crumb: 'nav.muscleMap' }, element: lazyPage(Explorer) },
  {
    path: 'exercises',
    handle: { crumb: 'nav.exercises' },
    children: [
      { index: true, permission: 'exercises.view', element: lazyPage(Library) },
      { path: ':idOrSlug', permission: 'exercises.view', handle: { crumb: 'common.details' }, element: lazyPage(Detail) },
    ],
  },
]

export const exercisesCoachRoutes = [
  {
    path: 'exercises',
    handle: { crumb: 'nav.exercises' },
    children: [
      { index: true, permission: 'exercises.view', element: lazyPage(Library) },
      { path: 'muscles', permission: 'exercises.view', handle: { crumb: 'exercises.explorer.coachTitle' }, element: lazyPage(Explorer) },
      { path: ':idOrSlug', permission: 'exercises.view', handle: { crumb: 'common.details' }, element: lazyPage(Detail) },
    ],
  },
]

export const exercisesPublicRoutes = [
  { path: 'muscles', element: lazyPage(Explorer) },
  { path: 'exercises', element: lazyPage(Library) },
  { path: 'exercises/:idOrSlug', element: lazyPage(Detail) },
]

export const exercisesAdminRoutes = [
  {
    path: 'exercises',
    handle: { crumb: 'nav.exercises' },
    children: [
      { index: true, permission: 'exercises.view', element: lazyPage(() => import('./admin/AdminExercisesPage')) },
      { path: 'new', permission: 'exercises.create', handle: { crumb: 'common.create' }, element: lazyPage(() => import('./admin/ExerciseFormPage')) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: 'exercises.view', element: lazyPage(() => import('./admin/AdminExerciseDetailPage')) },
          { path: 'edit', permission: 'exercises.update', handle: { crumb: 'common.edit' }, element: lazyPage(() => import('./admin/ExerciseFormPage')) },
        ],
      },
    ],
  },
  { path: 'muscle-groups', permission: 'muscles.manage', handle: { crumb: 'nav.muscleGroups' }, element: lazyPage(() => import('./admin/MuscleGroupsPage')) },
  { path: 'muscles', permission: 'muscles.manage', element: <Navigate to="../muscle-groups" replace /> },
  { path: 'body-regions', permission: 'muscles.manage', handle: { crumb: 'nav.bodyRegions' }, element: lazyPage(() => import('./admin/BodyRegionsPage')) },
  { path: 'equipment', permission: 'equipment.manage', handle: { crumb: 'nav.equipment' }, element: lazyPage(() => import('./admin/EquipmentPage')) },
  { path: 'exercise-categories', permission: 'categories.manage', handle: { crumb: 'nav.exerciseCategories' }, element: lazyPage(() => import('./admin/CategoriesPage')) },
  { path: 'movement-patterns', permission: 'categories.manage', handle: { crumb: 'exercises.lookups.patterns.title' }, element: lazyPage(() => import('./admin/MovementPatternsPage')) },
]
