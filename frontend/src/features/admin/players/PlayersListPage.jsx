import { useMemo, useRef, useState } from 'react'
import { Box, Button, Stack, Tooltip, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import FileUploadRoundedIcon from '@mui/icons-material/FileUploadRounded'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import MailRoundedIcon from '@mui/icons-material/MailRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import DataTable from '../../../components/table/DataTable'
import useServerTable from '../../../components/table/useServerTable'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import useFormat from '../../../hooks/useFormat'
import { AdminPageHeader, GoalChip, TagList } from '../shared/ui'
import { GENDERS, PERSON_STATUS, PLAYER_STATUSES, statusOptions } from '../shared/constants'
import AssignCoachDialog, { fetchCoaches } from './AssignCoachDialog'
import ImportDialog from './ImportDialog'
import { usePlayerLookups } from './usePlayerPortal'
import { playersApi, saveBlobResponse } from '../api'

/** Presentational: how stale is "last activity". */
export function ActivityCell({ value }) {
  const { t } = useTranslation()
  const { formatRelative, formatDateTime } = useFormat()
  if (!value) return <Typography variant="body2" color="text.disabled">{t('admin.players.never')}</Typography>
  const days = (Date.now() - new Date(value).getTime()) / 86400000
  const color = days > 14 ? 'error.main' : days > 5 ? 'warning.main' : 'success.main'
  return (
    <Tooltip title={formatDateTime(value)}>
      <Stack direction="row" spacing={0.75} alignItems="center">
        <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color }} />
        <Typography variant="body2">{formatRelative(value)}</Typography>
      </Stack>
    </Tooltip>
  )
}

export function usePlayerFilters({ withCoach = true } = {}) {
  const { t } = useTranslation()
  const lookups = usePlayerLookups()
  return useMemo(() => {
    const lk = lookups.data || {}
    return [
      { key: 'status', type: 'select', label: t('common.status'), options: statusOptions(t, PLAYER_STATUSES) },
      ...(withCoach
        ? [{
            key: 'coach_id', type: 'asyncSelect', label: t('admin.players.coach'),
            fetcher: async (s) => {
              const r = await fetchCoaches(s)
              return [{ id: 'none', name: t('admin.players.noCoach') }, ...(r.data || [])]
            },
            valueLabel: (v) => (v === 'none' ? t('admin.players.noCoach') : `#${v}`),
          }]
        : []),
      { key: 'experience_level_id', type: 'select', label: t('admin.players.level'), options: (lk.experience_levels || []).map((l) => ({ value: l.id, label: l.name })) },
      { key: 'primary_goal_id', type: 'select', label: t('admin.players.goal'), options: (lk.training_goals || []).map((g) => ({ value: g.id, label: g.name })) },
      { key: 'gender', type: 'select', label: t('admin.players.gender'), options: GENDERS.map((g) => ({ value: g, label: t(`admin.genders.${g}`) })) },
      { key: 'tags', type: 'text', label: t('admin.players.tags'), toParams: (v) => ({ tags: String(v).split(',').map((x) => x.trim()).filter(Boolean) }) },
      { key: 'inactive_days', type: 'select', label: t('admin.players.inactiveFor'), options: [3, 7, 14, 30, 60].map((d) => ({ value: d, label: t('admin.players.days', { count: d }) })) },
      { key: 'last_activity_at', type: 'dateRange', label: t('admin.players.lastActivity') },
      { key: 'start_date', type: 'dateRange', label: t('admin.players.startDate') },
      { key: 'created_at', type: 'dateRange', label: t('common.createdAt') },
    ]
  }, [t, lookups.data, withCoach])
}

export function usePlayerColumns({ withCoach = true } = {}) {
  const { t } = useTranslation()
  const { formatDate } = useFormat()
  return [
    { field: 'name', headerName: t('common.name'), sortable: true, primary: true, render: (r) => <UserAvatar user={r} showName subtitle={r.email} /> },
    ...(withCoach
      ? [{ field: 'coach', headerName: t('admin.players.coach'), render: (r) => (r.coach ? <UserAvatar name={r.coach.name} src={r.coach.avatar_url} size={24} showName /> : <Typography variant="body2" color="warning.main" sx={{ fontWeight: 600 }}>{t('admin.players.noCoach')}</Typography>) }]
      : []),
    { field: 'experience_level', headerName: t('admin.players.level'), hideOnMobile: true, render: (r) => r.experience_level?.name || '—' },
    { field: 'primary_goal', headerName: t('admin.players.goal'), render: (r) => <GoalChip goal={r.primary_goal} /> },
    { field: 'status', headerName: t('common.status'), sortable: true, render: (r) => (r.deleted_at ? <StatusChip status="archived" label={t('admin.common.deleted')} map={{ archived: { color: 'default' } }} /> : <StatusChip status={r.status} map={PERSON_STATUS} />) },
    { field: 'last_activity_at', headerName: t('admin.players.lastActivity'), sortable: true, render: (r) => <ActivityCell value={r.last_activity_at} /> },
    { field: 'tags', headerName: t('admin.players.tags'), hideOnMobile: true, render: (r) => <TagList tags={r.tags} /> },
    { field: 'start_date', headerName: t('admin.players.startDate'), sortable: true, hideOnMobile: true, defaultHidden: true, render: (r) => (r.start_date ? formatDate(r.start_date) : '—') },
    { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, defaultHidden: true, render: (r) => formatDate(r.created_at) },
  ]
}

export default function PlayersListPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const can = {
    create: useCan('players.create'), update: useCan('players.update'), del: useCan('players.delete'),
    assign: useCan('players.assign_coach'), import: useCan('players.import'), export: useCan('players.export'),
  }
  const filters = usePlayerFilters()
  const columns = usePlayerColumns()
  const table = useServerTable({ filters, defaultSort: '-created_at' })
  const [importOpen, setImportOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [assign, setAssign] = useState(null)
  const pending = useRef(null)

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'players'] })
  const run = async (fn, msg) => {
    await fn()
    toast.success(msg)
    refresh()
  }
  const doExport = async () => {
    setExporting(true)
    try {
      const params = { ...table.params }
      delete params.page
      delete params.per_page
      saveBlobResponse(await playersApi.exportCsv(params), 'players.csv')
      toast.success(t('admin.players.exported'))
    } catch (e) {
      toast.error(e)
    } finally {
      setExporting(false)
    }
  }
  const bulkAssign = (ids) =>
    new Promise((resolve, reject) => {
      pending.current = { resolve, reject, done: false }
      setAssign({ ids, names: [], bulk: true })
    })

  return (
    <Box>
      <AdminPageHeader
        title={t('nav.players')}
        subtitle={t('admin.players.subtitle')}
        actions={
          <>
            {can.import && <Button variant="outlined" color="inherit" startIcon={<FileUploadRoundedIcon />} onClick={() => setImportOpen(true)}>{t('admin.import.button')}</Button>}
            {can.export && <Button variant="outlined" color="inherit" startIcon={<FileDownloadRoundedIcon />} onClick={doExport} disabled={exporting}>{exporting ? t('common.working') : t('common.export')}</Button>}
            {can.create && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('admin.players.new')}</Button>}
          </>
        }
      />
      <DataTable
        table={table}
        queryKey={['admin', 'players']}
        fetcher={playersApi.list}
        filters={filters}
        columns={columns}
        searchPlaceholder={t('admin.players.search')}
        onRowClick={(r) => navigate(String(r.id))}
        bulkActions={[
          ...(can.update ? [
            { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, onAction: (ids) => playersApi.bulk({ action: 'activate', ids }) },
            { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, color: 'warning', confirm: { consequence: t('admin.players.suspendConsequence') }, onAction: (ids) => playersApi.bulk({ action: 'suspend', ids }) },
          ] : []),
          ...(can.assign ? [{ key: 'assign', label: t('admin.players.assignCoach'), icon: <SportsRoundedIcon fontSize="small" />, confirm: false, onAction: bulkAssign }] : []),
          ...(can.del ? [{ key: 'delete', label: t('common.delete'), color: 'error', icon: <DeleteRoundedIcon fontSize="small" />, confirm: { consequence: t('admin.players.deleteConsequence') }, onAction: (ids) => playersApi.bulk({ action: 'delete', ids }) }] : []),
        ]}
        rowActions={(r) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(r.id)) },
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, hidden: !can.update || Boolean(r.deleted_at), onClick: () => navigate(`${r.id}/edit`) },
          { key: 'assign', label: t('admin.players.assignCoach'), icon: <SportsRoundedIcon fontSize="small" />, hidden: !can.assign || Boolean(r.deleted_at), onClick: () => setAssign({ ids: [r.id], names: [r.name], current: r.coach }) },
          { key: 'invite', label: t('admin.common.sendInvite'), icon: <MailRoundedIcon fontSize="small" />, hidden: !can.update || Boolean(r.deleted_at), onClick: () => run(() => playersApi.action(r.id, 'invite'), t('admin.common.inviteSent')) },
          { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, hidden: !can.update || r.status === 'suspended' || Boolean(r.deleted_at),
            confirm: { title: t('admin.players.suspendTitle', { name: r.name }), consequence: t('admin.players.suspendConsequence'), destructive: true, confirmText: t('admin.common.suspend') },
            onClick: () => run(() => playersApi.action(r.id, 'suspend'), t('admin.common.suspendedDone')) },
          { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, hidden: !can.update || r.status !== 'suspended' || Boolean(r.deleted_at), onClick: () => run(() => playersApi.action(r.id, 'activate'), t('admin.common.activated')) },
          { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, hidden: !can.del || !r.deleted_at, onClick: () => run(() => playersApi.restore(r.id), t('admin.common.restored')) },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteRoundedIcon fontSize="small" />, hidden: !can.del || Boolean(r.deleted_at),
            confirm: { title: t('admin.players.deleteTitle'), description: r.name, consequence: t('admin.players.deleteConsequence'), destructive: true },
            onClick: () => run(() => playersApi.remove(r.id), t('admin.common.deleted')) },
        ]}
        emptyState={{ title: t('admin.players.emptyTitle'), description: t('admin.players.emptyText'), action: can.create ? { label: t('admin.players.new'), onClick: () => navigate('new') } : undefined }}
      />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <AssignCoachDialog
        open={Boolean(assign)}
        ids={assign?.ids || []}
        names={assign?.names || []}
        current={assign?.current || null}
        silent={Boolean(assign?.bulk)}
        onDone={() => {
          if (pending.current) {
            pending.current.done = true
            pending.current.resolve()
          }
        }}
        onClose={() => {
          if (pending.current && !pending.current.done) pending.current.reject(new Error(t('admin.players.assignCancelled')))
          pending.current = null
          setAssign(null)
        }}
      />
    </Box>
  )
}
