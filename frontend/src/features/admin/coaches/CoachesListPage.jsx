import { Box, Button, Stack, Tooltip, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import MailRoundedIcon from '@mui/icons-material/MailRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import DataTable from '../../../components/table/DataTable'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import useFormat from '../../../hooks/useFormat'
import { AdminPageHeader, Badge, CapacityBar } from '../shared/ui'
import { COACH_STATUSES, PERSON_STATUS, statusOptions } from '../shared/constants'
import { coachesApi } from '../api'

export function useCoachActions() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const canUpdate = useCan('coaches.update')
  const canDelete = useCan('coaches.delete')
  const run = async (fn, msg) => {
    await fn()
    toast.success(msg)
    qc.invalidateQueries({ queryKey: ['admin', 'coaches'] })
    qc.invalidateQueries({ queryKey: ['admin', 'players'] })
  }
  return (c, { onDeleted } = {}) => [
    { key: 'invite', label: t('admin.common.sendInvite'), icon: <MailRoundedIcon fontSize="small" />, hidden: !canUpdate || Boolean(c.deleted_at), onClick: () => run(() => coachesApi.action(c.id, 'invite'), t('admin.common.inviteSent')) },
    { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, hidden: !canUpdate || c.status === 'suspended' || Boolean(c.deleted_at),
      confirm: { title: t('admin.coaches.suspendTitle', { name: c.name }), consequence: t('admin.coaches.suspendConsequence'), destructive: true, confirmText: t('admin.common.suspend') },
      onClick: () => run(() => coachesApi.action(c.id, 'suspend'), t('admin.common.suspendedDone')) },
    { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, hidden: !canUpdate || c.status !== 'suspended' || Boolean(c.deleted_at), onClick: () => run(() => coachesApi.action(c.id, 'activate'), t('admin.common.activated')) },
    { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, hidden: !canDelete || !c.deleted_at, onClick: () => run(() => coachesApi.restore(c.id), t('admin.common.restored')) },
    { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteRoundedIcon fontSize="small" />, hidden: !canDelete || Boolean(c.deleted_at),
      confirm: { title: t('admin.coaches.deleteTitle'), description: c.name, consequence: t('admin.coaches.deleteConsequence', { count: c.players_count ?? 0 }), destructive: true },
      onClick: () => run(() => coachesApi.remove(c.id), t('admin.common.deleted')).then(() => onDeleted?.()) },
  ]
}

export default function CoachesListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const canCreate = useCan('coaches.create')
  const canUpdate = useCan('coaches.update')
  const { formatDate } = useFormat()
  const actions = useCoachActions()

  return (
    <Box>
      <AdminPageHeader
        title={t('nav.coaches')}
        subtitle={t('admin.coaches.subtitle')}
        actions={canCreate && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('admin.coaches.new')}</Button>}
      />
      <DataTable
        queryKey={['admin', 'coaches']}
        fetcher={coachesApi.list}
        defaultSort="name"
        searchPlaceholder={t('admin.coaches.search')}
        columns={[
          { field: 'name', headerName: t('common.name'), sortable: true, primary: true, render: (r) => <UserAvatar user={r} showName subtitle={r.email} /> },
          { field: 'specialization', headerName: t('admin.coaches.specialization'), render: (r) => (
            <Box>
              <Typography variant="body2" noWrap sx={{ maxWidth: 220 }}>{r.specialization || '—'}</Typography>
              {r.years_experience != null && <Typography variant="caption" color="text.secondary">{t('admin.coaches.yearsExp', { count: r.years_experience })}</Typography>}
            </Box>
          ) },
          { field: 'players_count', headerName: t('admin.coaches.capacity'), sortable: true, render: (r) => <CapacityBar value={r.players_count ?? 0} max={r.max_clients} /> },
          { field: 'status', headerName: t('common.status'), sortable: true, render: (r) => (
            <Stack direction="row" spacing={0.75} alignItems="center">
              {r.deleted_at ? <StatusChip status="archived" label={t('admin.common.deleted')} map={{ archived: { color: 'default' } }} /> : <StatusChip status={r.status} map={PERSON_STATUS} />}
              {r.is_public && <Tooltip title={t('admin.coaches.publicTip')}><span><Badge color="info"><PublicRoundedIcon sx={{ fontSize: 12 }} />{t('admin.coaches.public')}</Badge></span></Tooltip>}
              {!r.accepts_new_clients && <Badge color="warning">{t('admin.coaches.closed')}</Badge>}
            </Stack>
          ) },
          { field: 'hire_date', headerName: t('admin.coaches.hireDate'), sortable: true, hideOnMobile: true, defaultHidden: true, render: (r) => (r.hire_date ? formatDate(r.hire_date) : '—') },
          { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, render: (r) => formatDate(r.created_at) },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('common.status'), options: statusOptions(t, COACH_STATUSES) },
          { key: 'is_public', type: 'boolean', label: t('admin.coaches.public') },
          { key: 'accepts_new_clients', type: 'boolean', label: t('admin.coaches.acceptsNew') },
          { key: 'hire_date', type: 'dateRange', label: t('admin.coaches.hireDate') },
        ]}
        onRowClick={(r) => navigate(String(r.id))}
        rowActions={(r) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(r.id)) },
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, hidden: !canUpdate || Boolean(r.deleted_at), onClick: () => navigate(`${r.id}/edit`) },
          ...actions(r),
        ]}
        emptyState={{ title: t('admin.coaches.emptyTitle'), description: t('admin.coaches.emptyText'), action: canCreate ? { label: t('admin.coaches.new'), onClick: () => navigate('new') } : undefined }}
      />
    </Box>
  )
}
