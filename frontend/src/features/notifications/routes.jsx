import { Suspense, lazy } from 'react'
import { PageSkeleton } from '../../components/feedback/LoadingState'
import TopProgress from '../../components/feedback/TopProgress'
import './i18n'

export { default as NotificationsPopover } from './NotificationsPopover'

const NotificationsPage = lazy(() => import('./NotificationsPage'))
const PreferencesPage = lazy(() => import('./PreferencesPage'))
const TemplatesPage = lazy(() => import('./TemplatesPage'))
const TemplateEditorPage = lazy(() => import('./TemplateEditorPage'))
const AnnouncementsPage = lazy(() => import('./AnnouncementsPage'))
const AnnouncementFormPage = lazy(() => import('./AnnouncementFormPage'))

const page = (C) => (
  <Suspense fallback={<><TopProgress /><PageSkeleton /></>}>
    <C />
  </Suspense>
)

/** Notification center + preferences — every portal. */
const centerRoutes = [
  { path: 'notifications', handle: { crumb: 'notifications.title' }, element: page(NotificationsPage) },
  { path: 'settings/notifications', handle: { crumb: 'notifications.prefsTitle' }, element: page(PreferencesPage) },
]

const announcementRoutes = [
  { path: 'announcements', permission: 'announcements.send', handle: { crumb: 'notifications.ann.title' }, element: page(AnnouncementsPage) },
  { path: 'announcements/new', permission: 'announcements.send', handle: { crumb: 'notifications.ann.new' }, element: page(AnnouncementFormPage) },
  { path: 'announcements/:id', permission: 'announcements.send', handle: { crumb: 'notifications.ann.edit' }, element: page(AnnouncementFormPage) },
]

export const notificationsAdminRoutes = [
  ...centerRoutes,
  ...announcementRoutes,
  { path: 'notification-templates', permission: 'notifications.manage', handle: { crumb: 'nav.notificationTemplates' }, element: page(TemplatesPage) },
  { path: 'notification-templates/:id', permission: 'notifications.manage', handle: { crumb: 'notifications.tpl.editTitle' }, element: page(TemplateEditorPage) },
]
export const notificationsCoachRoutes = [...centerRoutes, ...announcementRoutes]
export const notificationsPlayerRoutes = [...centerRoutes]
