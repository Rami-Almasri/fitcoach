import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import StatusChip from '../../../components/display/StatusChip'
import DataTable from '../../../components/table/DataTable'
import useFormat from '../../../hooks/useFormat'
import { coachCheckInsApi } from '../api'
import { CHECKIN_STATUS } from '../checkins/statuses'
import '../i18n'

/** Coach player-profile tab: this player's check-ins (opens the review page). */
export default function PlayerCheckInsTab({ player }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { formatDate, formatRelative } = useFormat()
  return (
    <DataTable
      queryKey={['progress', 'player-checkins', player.id]}
      urlKey="ci"
      fetcher={coachCheckInsApi.list}
      extraParams={{ filter: { player_id: player.id } }}
      defaultSort="-due_at"
      onRowClick={(r) => navigate(`/coach/check-ins/${r.id}`)}
      columns={[
        { field: 'form', headerName: t('progress.checkins.formName'), primary: true, render: (r) => r.form?.name },
        { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={CHECKIN_STATUS} /> },
        { field: 'due_at', headerName: t('progress.checkins.dueAt'), sortable: true, render: (r) => formatDate(r.due_at, { dateStyle: 'medium' }) },
        { field: 'submitted_at', headerName: t('progress.checkins.submittedAt'), hideOnMobile: true, render: (r) => (r.submitted_at ? formatRelative(r.submitted_at) : '—') },
      ]}
      emptyState={{ icon: <FactCheckRoundedIcon />, title: t('progress.checkins.inboxEmptyTitle'), description: t('progress.checkins.inboxEmptyText') }}
    />
  )
}
