import { lazy } from 'react'

/**
 * Player profile tab registry — the extension point for other modules.
 *
 * Each entry: `{ key, labelKey, component, permission?, feature?, portals?, order? }`
 *  - `component`: a React component (usually `lazy(() => import(...))`). It receives
 *    `{ player, portal: 'admin'|'coach', api, refetch }` where `api` is `playersApiFor(portal)`.
 *  - `permission` / `feature`: the tab is hidden unless `useCan(permission)` / `useFeature(feature)` pass.
 *  - `portals`: limit to `['admin']` or `['coach']` (default: both).
 *  - `order`: sort position (core tabs use 10–50; append yours at 60+).
 *
 * Other modules append from their own code (no edit to this file needed), e.g. in a module entry file
 * imported by its routes:
 *
 *   import { registerPlayerProfileTab } from '../admin/players/profileTabs'
 *   registerPlayerProfileTab({ key: 'progress', labelKey: 'progress.tab', feature: 'progress', permission: 'progress.view',
 *     order: 60, component: lazy(() => import('./PlayerProgressTab')) })
 *
 * Pushing directly onto `playerProfileTabs` also works.
 */
export const playerProfileTabs = [
  { key: 'overview', labelKey: 'admin.players.tabs.overview', order: 10, component: lazy(() => import('./tabs/OverviewTab')) },
  { key: 'personal', labelKey: 'admin.players.tabs.personal', order: 20, component: lazy(() => import('./tabs/PersonalTab')) },
  { key: 'goals', labelKey: 'admin.players.tabs.goals', order: 30, component: lazy(() => import('./tabs/GoalsTab')) },
  { key: 'activity', labelKey: 'admin.players.tabs.activity', order: 40, component: lazy(() => import('./tabs/ActivityTab')) },
  { key: 'notes', labelKey: 'admin.players.tabs.notes', order: 50, permission: 'notes.manage', component: lazy(() => import('./tabs/NotesTab')) },
]

/** Adds (or replaces by key) a profile tab. Returns an unregister function. */
export function registerPlayerProfileTab(tab) {
  const i = playerProfileTabs.findIndex((x) => x.key === tab.key)
  if (i >= 0) playerProfileTabs.splice(i, 1, tab)
  else playerProfileTabs.push(tab)
  return () => {
    const j = playerProfileTabs.indexOf(tab)
    if (j >= 0) playerProfileTabs.splice(j, 1)
  }
}

/** Tabs sorted by `order` (stable). */
export function sortedPlayerProfileTabs() {
  return playerProfileTabs.map((t, i) => ({ t, i })).sort((a, b) => (a.t.order ?? 100) - (b.t.order ?? 100) || a.i - b.i).map((x) => x.t)
}

/**
 * Membership slot in the profile header. The billing module can set a component here
 * (`setPlayerMembershipSlot(Component)`); it receives `{ player, portal }`.
 */
export const playerProfileSlots = { membership: null }
export function setPlayerMembershipSlot(Component) {
  playerProfileSlots.membership = Component
}
