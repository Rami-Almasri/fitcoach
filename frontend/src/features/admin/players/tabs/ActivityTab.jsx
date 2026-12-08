import { useTranslation } from 'react-i18next'
import SectionCard from '../../../../components/display/SectionCard'
import AuditTimeline from '../../audit/AuditTimeline'

export default function ActivityTab({ player, portal, api }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('admin.players.tabs.activity')} subtitle={t('admin.players.activityHint')}>
      <AuditTimeline queryKey={[portal, 'players', player.id, 'activity']} fetcher={(params) => api.activity(player.id, params)} perPage={20} />
    </SectionCard>
  )
}
