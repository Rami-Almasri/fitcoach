import { useTranslation } from 'react-i18next'
import AppShell from './shell/AppShell'
import adminNav from '../routes/nav/adminNav'

/** Admin portal layout (sidebar + top bar). */
export default function AdminLayout() {
  const { t } = useTranslation()
  return <AppShell nav={adminNav} portalLabel={t('shell.portals.admin')} />
}
