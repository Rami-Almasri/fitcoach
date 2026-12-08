import { Suspense, lazy } from 'react'
import { lazyPage } from '../../routes/lazyPage'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import './i18n'

/** Gamification routes (points, levels, badges, challenges, leaderboards), spread into the portal route tables. */
const StaffChallengesPage = lazy(() => import('./staff/StaffChallengesPage'))
const StaffChallengeDetailPage = lazy(() => import('./staff/StaffChallengeDetailPage'))

const page = (Component, props = {}) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <Component {...props} />
  </Suspense>
)

const staffChallengeRoutes = (portal, permission) => [
  {
    path: 'challenges',
    handle: { crumb: 'nav.challenges' },
    children: [
      { index: true, permission, feature: 'challenges', element: page(StaffChallengesPage, { portal }) },
      { path: ':id', permission, feature: 'challenges', handle: { crumb: 'common.details' }, element: page(StaffChallengeDetailPage, { portal }) },
    ],
  },
]

export const gamificationAdminRoutes = [
  ...staffChallengeRoutes('admin', ['gamification.manage', 'challenges.manage']),
  { path: 'badges', permission: 'gamification.manage', feature: 'gamification', handle: { crumb: 'nav.badges' }, element: lazyPage(() => import('./admin/GamificationHubPage')) },
]

export const gamificationCoachRoutes = staffChallengeRoutes('coach', 'challenges.manage')

export const gamificationPlayerRoutes = [
  { path: 'achievements', feature: 'gamification', handle: { crumb: 'nav.achievements' }, element: lazyPage(() => import('./player/AchievementsPage')) },
  { path: 'leaderboard', feature: 'gamification', handle: { crumb: 'nav.leaderboard' }, element: lazyPage(() => import('./player/LeaderboardPage')) },
  {
    path: 'challenges',
    handle: { crumb: 'nav.challenges' },
    children: [
      { index: true, feature: 'challenges', element: lazyPage(() => import('./player/PlayerChallengesPage')) },
      { path: ':id', feature: 'challenges', handle: { crumb: 'common.details' }, element: lazyPage(() => import('./player/PlayerChallengeDetailPage')) },
    ],
  },
]
