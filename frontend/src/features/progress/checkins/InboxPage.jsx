import { Button, Stack } from '@mui/material'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import DataTable from '../../../components/table/DataTable'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { coachCheckInsApi, coachPlayersLookup } from '../api'
import { CHECKIN_STATUS, CHECKIN_STATUSES } from './statuses'
import '../i18n'

/** Coach review inbox: filter by status/player/date, open to review. */
export default function InboxPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { formatDate, formatRelative } = useFormat()
  const canManage = useCan('checkins.manage')
  return (
    <Stack spacing={3}>
      <PageHeader
        title={t('progress.checkins.inboxTitle')} subtitle={t('progress.checkins.inboxSubtitle')}
        actions={canManage && <Button variant="outlined" startIcon={<TuneRoundedIcon />} component={RouterLink} to="forms">{t('progress.checkins.manageForms')}</Button>}
      />
      <DataTable
        queryKey={['progress', 'inbox']}
        fetcher={coachCheckInsApi.list}
        defaultSort="-submitted_at"
        onRowClick={(r) => navigate(String(r.id))}
        columns={[
          { field: 'player', headerName: t('progress.checkins.player'), primary: true, render: (r) => <UserAvatar name={r.player?.name} src={r.player?.avatar_url} showName subtitle={r.form?.name} /> },
          { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={CHECKIN_STATUS} /> },
          { field: 'due_at', headerName: t('progress.checkins.dueAt'), sortable: true, hideOnMobile: true, render: (r) => formatDate(r.due_at, { dateStyle: 'medium' }) },
          { field: 'submitted_at', headerName: t('progress.checkins.submittedAt'), sortable: true, render: (r) => (r.submitted_at ? formatRelative(r.submitted_at) : '—') },
        ]}
        filters={[
          { key: 'status', type: 'multiselect', label: t('common.status'), options: CHECKIN_STATUSES.map((s) => ({ value: s, label: t(`progress.checkins.status.${s}`) })) },
          { key: 'player_id', type: 'asyncSelect', label: t('progress.checkins.player'), fetcher: coachPlayersLookup },
          { key: 'due_at', type: 'dateRange', label: t('progress.checkins.dueAt') },
        ]}
        emptyState={{ icon: <FactCheckRoundedIcon />, title: t('progress.checkins.inboxEmptyTitle'), description: t('progress.checkins.inboxEmptyText') }}
      />
    </Stack>
  )
}
