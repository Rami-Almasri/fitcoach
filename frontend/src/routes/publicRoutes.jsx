import { lazyPage } from './lazyPage'
import { exercisesPublicRoutes } from '../features/exercises/routes'
import { publicSiteRoutes } from '../features/public/routes'

/**
 * Public (marketing / CMS) routes rendered inside PublicLayout, relative to `/`.
 * Auth pages live in routes/index.jsx under AuthLayout.
 */
const publicRoutes = [
  { index: true, element: lazyPage(() => import('../features/public/HomePage')) },
  // Exercise library & muscle explorer — see features/exercises/routes.jsx
  ...exercisesPublicRoutes,
  // CMS website: pages, coaches, programs, blog, FAQ, contact — see features/public/routes.jsx
  ...publicSiteRoutes,
]

export default publicRoutes
