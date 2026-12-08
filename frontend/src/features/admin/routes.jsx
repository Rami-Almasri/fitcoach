import { lazyPage } from '../../routes/lazyPage'

/**
 * Admin-module route entries (spread into routes/adminRoutes.jsx and routes/coachRoutes.jsx).
 * Paths match routes/nav/adminNav.js so the sidebar items light up. Permissions sit on the leaf
 * entries; parents only carry the breadcrumb.
 */
const page = (importer) => lazyPage(importer)

const PlayersList = () => import('./players/PlayersListPage')
const PlayerForm = () => import('./players/PlayerFormPage')
const PlayerProfile = () => import('./players/PlayerProfilePage')

export const adminModuleRoutes = [
  {
    path: 'gyms',
    handle: { crumb: 'nav.gyms' },
    children: [
      { index: true, permission: 'gyms.view', element: page(() => import('./gyms/GymsListPage')) },
      { path: 'new', permission: 'gyms.create', handle: { crumb: 'common.create' }, element: page(() => import('./gyms/GymFormPage')) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: 'gyms.view', element: page(() => import('./gyms/GymDetailPage')) },
          { path: 'edit', permission: 'gyms.update', handle: { crumb: 'common.edit' }, element: page(() => import('./gyms/GymFormPage')) },
        ],
      },
    ],
  },
  { path: 'my-gym', permission: 'gyms.view', handle: { crumb: 'admin.myGym.title' }, element: page(() => import('./mygym/MyGymPage')) },
  { path: 'branding', permission: 'branding.manage', handle: { crumb: 'nav.branding' }, element: page(() => import('./mygym/BrandingPage')) },
  {
    path: 'coaches',
    handle: { crumb: 'nav.coaches' },
    children: [
      { index: true, permission: 'coaches.view', element: page(() => import('./coaches/CoachesListPage')) },
      { path: 'new', permission: 'coaches.create', handle: { crumb: 'common.create' }, element: page(() => import('./coaches/CoachFormPage')) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: 'coaches.view', element: page(() => import('./coaches/CoachDetailPage')) },
          { path: 'edit', permission: 'coaches.update', handle: { crumb: 'common.edit' }, element: page(() => import('./coaches/CoachFormPage')) },
        ],
      },
    ],
  },
  {
    path: 'players',
    handle: { crumb: 'nav.players' },
    children: [
      { index: true, permission: ['players.view', 'players.view_all'], element: page(PlayersList) },
      { path: 'new', permission: 'players.create', handle: { crumb: 'common.create' }, element: page(PlayerForm) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: ['players.view', 'players.view_all'], element: page(PlayerProfile) },
          { path: 'edit', permission: 'players.update', handle: { crumb: 'common.edit' }, element: page(PlayerForm) },
        ],
      },
    ],
  },
  { path: 'users', permission: 'users.view', handle: { crumb: 'nav.users' }, element: page(() => import('./users/UsersPage')) },
  {
    path: 'roles',
    handle: { crumb: 'nav.roles' },
    children: [
      { index: true, permission: 'roles.manage', element: page(() => import('./users/RolesPage')) },
      { path: 'new', permission: 'roles.manage', handle: { crumb: 'common.create' }, element: page(() => import('./users/RoleEditorPage')) },
      { path: ':id', permission: 'roles.manage', handle: { crumb: 'common.edit' }, element: page(() => import('./users/RoleEditorPage')) },
    ],
  },
  {
    path: 'role-templates',
    handle: { crumb: 'admin.roles.templates' },
    children: [
      { index: true, permission: 'roles.manage', element: page(() => import('./users/RoleTemplatesPage')) },
      { path: 'new', permission: 'roles.manage', handle: { crumb: 'common.create' }, element: page(() => import('./users/RoleEditorPage')) },
      { path: ':id', permission: 'roles.manage', handle: { crumb: 'common.edit' }, element: page(() => import('./users/RoleEditorPage')) },
    ],
  },
  { path: 'settings', permission: 'settings.manage', handle: { crumb: 'nav.settings' }, element: page(() => import('./settings/SettingsPage')) },
  { path: 'training-goals', permission: 'lookups.manage', handle: { crumb: 'admin.lookups.training_goals' }, element: page(() => import('./lookups/TrainingGoalsPage')) },
  { path: 'experience-levels', permission: 'lookups.manage', handle: { crumb: 'admin.lookups.experience_levels' }, element: page(() => import('./lookups/ExperienceLevelsPage')) },
  { path: 'custom-fields', permission: 'custom_fields.manage', handle: { crumb: 'nav.customFields' }, element: page(() => import('./customFields/CustomFieldsPage')) },
  { path: 'feature-flags', permission: 'features.manage', handle: { crumb: 'nav.featureFlags' }, element: page(() => import('./featureFlags/FeatureFlagsPage')) },
  { path: 'audit-logs', permission: 'audit.view', handle: { crumb: 'nav.auditLogs' }, element: page(() => import('./audit/AuditLogsPage')) },
  { path: 'system-health', permission: ['system.health', 'system.view'], handle: { crumb: 'nav.systemHealth' }, element: page(() => import('./health/SystemHealthPage')) },
]

export const coachModuleRoutes = [
  {
    path: 'players',
    handle: { crumb: 'nav.players' },
    children: [
      { index: true, permission: ['players.view', 'players.view_all'], element: page(() => import('./players/CoachPlayersPage')) },
      { path: 'new', permission: 'players.create', handle: { crumb: 'common.create' }, element: page(PlayerForm) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: ['players.view', 'players.view_all'], element: page(PlayerProfile) },
          { path: 'edit', permission: 'players.update', handle: { crumb: 'common.edit' }, element: page(PlayerForm) },
        ],
      },
    ],
  },
]
