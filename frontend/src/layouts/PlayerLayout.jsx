import { useTranslation } from 'react-i18next'
import AppShell from './shell/AppShell'
import playerNav from '../routes/nav/playerNav'

/** Player portal layout — bottom navigation on mobile, narrower content. */
export default function PlayerLayout() {
  const { t } = useTranslation()
  return <AppShell nav={playerNav} portalLabel={t('shell.portals.player')} bottomNav maxWidth={1200} />
}
