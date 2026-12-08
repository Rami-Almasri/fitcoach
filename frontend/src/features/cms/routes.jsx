import { lazyPage } from '../../routes/lazyPage'
import './i18n'

/** CMS admin routes (relative to `/admin`). Paths match routes/nav/adminNav.js (pages, blog, faq). */
const perm = 'cms.manage'

export const cmsAdminRoutes = [
  {
    path: 'pages',
    handle: { crumb: 'nav.pages' },
    children: [
      { index: true, permission: perm, feature: 'cms', element: lazyPage(() => import('./PagesListPage')) },
      { path: 'new', permission: perm, feature: 'cms', handle: { crumb: 'cms.pages.new' }, element: lazyPage(() => import('./PageEditorPage')) },
      { path: ':id', permission: perm, feature: 'cms', handle: { crumb: 'cms.pages.edit' }, element: lazyPage(() => import('./PageEditorPage')) },
    ],
  },
  {
    path: 'blog',
    handle: { crumb: 'nav.blog' },
    children: [
      { index: true, permission: perm, feature: 'cms', element: lazyPage(() => import('./BlogListPage')) },
      { path: 'new', permission: perm, feature: 'cms', handle: { crumb: 'cms.blog.new' }, element: lazyPage(() => import('./BlogEditorPage')) },
      { path: ':id', permission: perm, feature: 'cms', handle: { crumb: 'cms.blog.edit' }, element: lazyPage(() => import('./BlogEditorPage')) },
    ],
  },
  { path: 'faq', permission: perm, feature: 'cms', handle: { crumb: 'nav.faq' }, element: lazyPage(() => import('./FaqManagerPage')) },
  { path: 'contact-messages', permission: perm, feature: 'cms', handle: { crumb: 'cms.messages.title' }, element: lazyPage(() => import('./MessagesPage')) },
  { path: 'marketplace-moderation', permission: perm, feature: 'marketplace', handle: { crumb: 'cms.marketplace.title' }, element: lazyPage(() => import('./MarketplaceModerationPage')) },
]

/** Coach portal has no CMS pages yet (public profile is edited from the coach account); kept for the route-table contract. */
export const cmsCoachRoutes = []
