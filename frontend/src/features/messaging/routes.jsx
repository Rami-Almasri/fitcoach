import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import './i18n'

const MessagesPage = lazy(() => import('./MessagesPage'))
const page = (C) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <C />
  </Suspense>
)

/** Messaging routes (same for coach, player and admin portals). */
export const messagingRoutes = [
  { path: 'messages', permission: 'messages.use', feature: 'messaging', handle: { crumb: 'nav.messages' }, element: page(MessagesPage) },
]

export const messagingCoachRoutes = messagingRoutes
export const messagingPlayerRoutes = messagingRoutes
export const messagingAdminRoutes = messagingRoutes
