import { lazyPage } from '../../routes/lazyPage'
import './i18n'

/**
 * Public website routes (relative to `/`, rendered inside PublicLayout). The home index lives in routes/publicRoutes.jsx.
 * `:slug` (and `p/:slug`) render any published CMS page — about, services, legal pages… — static routes always win.
 * Exercise library routes (`/exercises*`, `/muscles`) are owned by features/exercises.
 */
const CmsPage = () => import('./CmsPage')

export const publicSiteRoutes = [
  { path: 'contact', element: lazyPage(() => import('./ContactPage')) },
  { path: 'coaches', feature: 'cms', element: lazyPage(() => import('./CoachesPage')) },
  { path: 'coaches/:slug', feature: 'cms', element: lazyPage(() => import('./CoachProfilePage')) },
  { path: 'programs', feature: 'marketplace', element: lazyPage(() => import('./ProgramsPage')) },
  { path: 'programs/:slug', feature: 'marketplace', element: lazyPage(() => import('./ProgramDetailPage')) },
  { path: 'blog', feature: 'cms', element: lazyPage(() => import('./BlogPage')) },
  { path: 'blog/:slug', feature: 'cms', element: lazyPage(() => import('./BlogPostPage')) },
  { path: 'faq', feature: 'cms', element: lazyPage(() => import('./FaqPage')) },
  { path: 'p/:slug', element: lazyPage(CmsPage) },
  { path: ':slug', element: lazyPage(CmsPage) },
]
