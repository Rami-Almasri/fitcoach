import { useState } from 'react'
import { Avatar, Box, Button, FormControlLabel, Stack, Switch, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import { Navigate, Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import DataTable from '../../../components/table/DataTable'
import StatusChip from '../../../components/display/StatusChip'
import useFormat from '../../../hooks/useFormat'
import { AdminPageHeader, ReasonDialog } from '../shared/ui'
import { GYM_STATUS, GYM_STATUSES, statusOptions } from '../shared/constants'
import { countryName } from '../shared/fields'
import { gymsApi } from '../api'

export function GymLogo({ gym, size = 36 }) {
  return (
    <Avatar variant="rounded" src={gym?.logo_url || undefined} alt={gym?.name} sx={{ width: size, height: size, borderRadius: 2, bgcolor: 'action.selected', color: 'text.secondary' }}>
      <ApartmentRoundedIcon fontSize="small" />
    </Avatar>
  )
}

/** Platform gyms list (super admin). Gym owners are redirected to "My gym". */
export default function GymsListPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDate, formatNumber } = useFormat()
  const [trashed, setTrashed] = useState(false)
  const [suspending, setSuspending] = useState(null)
  const [busy, setBusy] = useState(false)

  if (!user?.is_super_admin) return <Navigate to="/admin/my-gym" replace />

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'gyms'] })
  const act = async (fn, msg) => {
    await fn()
    toast.success(msg)
    refresh()
  }

  const submitSuspend = async (reason) => {
    setBusy(true)
    try {
      await gymsApi.action(suspending.id, 'suspend', { reason })
      toast.success(t('admin.gyms.suspended'))
      setSuspending(null)
      refresh()
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box>
      <AdminPageHeader
        eyebrow={t('admin.common.platform')}
        title={t('nav.gyms')}
        subtitle={t('admin.gyms.subtitle')}
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">
            {t('admin.gyms.new')}
          </Button>
        }
      />
      <DataTable
        queryKey={['admin', 'gyms']}
        fetcher={gymsApi.list}
        defaultSort="-created_at"
        extraParams={trashed ? { trashed: 1 } : undefined}
        searchPlaceholder={t('admin.gyms.search')}
        columns={[
          {
            field: 'name', headerName: t('common.name'), sortable: true, primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                <GymLogo gym={r} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>{r.name}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>/{r.slug}</Typography>
                </Box>
              </Stack>
            ),
          },
          { field: 'city', headerName: t('admin.gyms.location'), sortable: true, render: (r) => [r.city, countryName(r.country, i18n.language) || r.country].filter(Boolean).join(', ') || '—' },
          { field: 'status', headerName: t('common.status'), sortable: true, render: (r) => (r.deleted_at ? <StatusChip status="archived" map={{ archived: { color: 'default' } }} label={t('admin.common.deleted')} /> : <StatusChip status={r.status} map={GYM_STATUS} />) },
          { field: 'coaches_count', headerName: t('nav.coaches'), align: 'right', hideOnMobile: true, render: (r) => <span className="fc-num">{formatNumber(r.coaches_count ?? 0)}</span> },
          { field: 'players_count', headerName: t('nav.players'), align: 'right', render: (r) => (
            <Box className="fc-num">
              {formatNumber(r.players_count ?? 0)}
              <Typography component="span" variant="caption" color="text.secondary"> · {formatNumber(r.active_players_count ?? 0)} {t('status.active')}</Typography>
            </Box>
          ) },
          { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, render: (r) => formatDate(r.created_at) },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('common.status'), options: statusOptions(t, GYM_STATUSES) },
          { key: 'country', type: 'text', label: t('admin.gyms.countryCode') },
          { key: 'created_at', type: 'dateRange', label: t('common.createdAt') },
        ]}
        toolbarActions={<FormControlLabel control={<Switch size="small" checked={trashed} onChange={(e) => setTrashed(e.target.checked)} />} label={t('admin.common.showDeleted')} sx={{ m: 0, whiteSpace: 'nowrap' }} />}
        onRowClick={(r) => navigate(String(r.id))}
        rowActions={(r) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(r.id)) },
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${r.id}/edit`), hidden: Boolean(r.deleted_at) },
          { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, onClick: () => setSuspending(r), hidden: Boolean(r.deleted_at) || r.status === 'suspended' },
          { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, hidden: Boolean(r.deleted_at) || r.status !== 'suspended', onClick: () => act(() => gymsApi.action(r.id, 'activate'), t('admin.gyms.activated')) },
          { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, hidden: !r.deleted_at, onClick: () => act(() => gymsApi.restore(r.id), t('admin.common.restored')) },
          {
            key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteRoundedIcon fontSize="small" />, hidden: Boolean(r.deleted_at),
            confirm: { title: t('admin.gyms.deleteTitle'), description: r.name, consequence: t('admin.gyms.deleteConsequence'), destructive: true, typeToConfirm: r.slug },
            onClick: () => act(() => gymsApi.remove(r.id), t('admin.common.deleted')),
          },
        ]}
        emptyState={{ title: t('admin.gyms.emptyTitle'), description: t('admin.gyms.emptyText'), action: { label: t('admin.gyms.new'), onClick: () => navigate('new') } }}
      />
      <ReasonDialog
        open={Boolean(suspending)}
        title={t('admin.gyms.suspendTitle', { name: suspending?.name || '' })}
        description={t('admin.gyms.suspendConsequence')}
        required
        loading={busy}
        confirmText={t('admin.common.suspend')}
        onClose={() => setSuspending(null)}
        onSubmit={submitSuspend}
      />
    </Box>
  )
}
