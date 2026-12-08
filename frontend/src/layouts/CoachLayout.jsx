import { useTranslation } from 'react-i18next'
import AppShell from './shell/AppShell'
import coachNav from '../routes/nav/coachNav'

/** Coach portal layout (sidebar + top bar). */
export default function CoachLayout() {
  const { t } = useTranslation()
  return <AppShell nav={coachNav} portalLabel={t('shell.portals.coach')} />
}
