import { useState } from 'react'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Typography } from '@mui/material'
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth, useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import DataTable from '../../../components/table/DataTable'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import { TableSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { AdminPageHeader, Badge } from '../shared/ui'
import { PERSON_STATUS, statusOptions } from '../shared/constants'
import { gymsApi, rolesApi, usersApi } from '../api'

function RolesDialog({ user, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const roles = useQuery({ queryKey: ['admin', 'roles', 'options'], queryFn: () => rolesApi.list({ per_page: 100 }), enabled: Boolean(user) })
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await usersApi.setRoles(user.id, selected)
      toast.success(t('admin.users.rolesSaved'))
      qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      qc.invalidateQueries({ queryKey: ['admin', 'roles'] })
      onClose()
    } catch (e) {
      const perms = e?.errors?.permissions || e?.errors?.roles
      setError(e?.status === 403 ? t('admin.roles.forbiddenGrant', { list: Array.isArray(perms) ? perms.join(', ') : '' }) : Array.isArray(perms) ? perms[0] : e?.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={Boolean(user)} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" TransitionProps={{ onEnter: () => { setSelected((user?.roles || []).map((r) => r.id)); setError(null) } }}>
      <DialogTitle>{t('admin.users.setRolesFor', { name: user?.name || '' })}</DialogTitle>
      <DialogContent dividers>
        {roles.isLoading ? <TableSkeleton rows={4} columns={1} /> : (
          <Stack>
            {(roles.data?.data || []).map((r) => (
              <FormControlLabel
                key={r.id}
                control={<Checkbox checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />}
                label={
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.name} {r.is_locked && <LockRoundedIcon sx={{ fontSize: 13, verticalAlign: 'middle', color: 'text.secondary' }} />}</Typography>
                    {r.description && <Typography variant="caption" color="text.secondary">{r.description}</Typography>}
                  </Box>
                }
                sx={{ alignItems: 'flex-start', py: 0.5, '& .MuiCheckbox-root': { pt: 0.25 } }}
              />
            ))}
          </Stack>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={save} disabled={busy}>{t('common.save')}</Button>
      </DialogActions>
    </Dialog>
  )
}

export default function UsersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { user: me } = useAuth()
  const { formatDate, formatRelative } = useFormat()
  const canRoles = useCan('roles.manage')
  const canUpdate = useCan('users.update')
  const [rolesFor, setRolesFor] = useState(null)
  const roles = useQuery({ queryKey: ['admin', 'roles', 'options'], queryFn: () => rolesApi.list({ per_page: 100 }), enabled: canRoles })
  const platform = me?.is_super_admin
  const run = async (fn, msg) => {
    await fn()
    toast.success(msg)
    qc.invalidateQueries({ queryKey: ['admin', 'users'] })
  }
  const typeOf = (u) => (u.coach_id ? 'coach' : u.player_id ? 'player' : 'staff')

  return (
    <Box>
      <AdminPageHeader
        title={t('nav.users')}
        subtitle={t('admin.users.subtitle')}
        actions={canRoles && <Button variant="outlined" color="inherit" startIcon={<AdminPanelSettingsRoundedIcon />} onClick={() => navigate('/admin/roles')}>{t('nav.roles')}</Button>}
      />
      <DataTable
        queryKey={['admin', 'users']}
        fetcher={usersApi.list}
        defaultSort="-created_at"
        searchPlaceholder={t('admin.users.search')}
        columns={[
          { field: 'name', headerName: t('common.name'), sortable: true, primary: true, render: (u) => <UserAvatar user={u} showName subtitle={u.email} /> },
          { field: 'type', headerName: t('admin.users.type'), render: (u) => <Badge color={{ coach: 'secondary', player: 'primary', staff: 'info' }[typeOf(u)]}>{t(`admin.users.types.${typeOf(u)}`)}</Badge> },
          { field: 'roles', headerName: t('nav.roles'), render: (u) => (
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {u.is_super_admin && <Badge color="error">{t('admin.users.superAdmin')}</Badge>}
              {(u.roles || []).map((r) => <Badge key={r.id ?? r} color="default">{r.name ?? r}</Badge>)}
              {!u.is_super_admin && !u.roles?.length && <Typography variant="body2" color="text.disabled">—</Typography>}
            </Stack>
          ) },
          { field: 'status', headerName: t('common.status'), sortable: true, render: (u) => <StatusChip status={u.status} map={PERSON_STATUS} /> },
          { field: 'last_login_at', headerName: t('admin.players.lastLogin'), sortable: true, hideOnMobile: true, render: (u) => (u.last_login_at ? formatRelative(u.last_login_at) : t('admin.players.never')) },
          { field: 'created_at', headerName: t('common.createdAt'), sortable: true, hideOnMobile: true, defaultHidden: true, render: (u) => formatDate(u.created_at) },
        ]}
        filters={[
          ...(canRoles ? [{ key: 'role', type: 'select', label: t('admin.users.role'), options: (roles.data?.data || []).map((r) => ({ value: r.id, label: r.name })) }] : []),
          { key: 'status', type: 'select', label: t('common.status'), options: statusOptions(t, ['active', 'suspended', 'inactive', 'pending']) },
          { key: 'type', type: 'select', label: t('admin.users.type'), options: ['coach', 'player', 'staff'].map((x) => ({ value: x, label: t(`admin.users.types.${x}`) })) },
          ...(platform ? [{ key: 'gym_id', type: 'asyncSelect', label: t('admin.users.gym'), fetcher: (s) => gymsApi.list({ search: s, per_page: 20 }) }] : []),
          { key: 'last_login_at', type: 'dateRange', label: t('admin.players.lastLogin') },
          { key: 'created_at', type: 'dateRange', label: t('common.createdAt') },
        ]}
        onRowClick={(u) => (u.coach_id ? navigate(`/admin/coaches/${u.coach_id}`) : u.player_id ? navigate(`/admin/players/${u.player_id}`) : canRoles && u.id !== me?.id ? setRolesFor(u) : undefined)}
        rowActions={(u) => [
          { key: 'open', label: t('admin.users.openProfile'), icon: <OpenInNewRoundedIcon fontSize="small" />, hidden: !u.coach_id && !u.player_id, onClick: () => navigate(u.coach_id ? `/admin/coaches/${u.coach_id}` : `/admin/players/${u.player_id}`) },
          { key: 'roles', label: t('admin.users.setRoles'), icon: <AdminPanelSettingsRoundedIcon fontSize="small" />, hidden: !canRoles || !canUpdate || u.id === me?.id || u.is_super_admin, onClick: () => setRolesFor(u) },
          { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, color: 'error', divider: true, hidden: !canUpdate || u.status === 'suspended' || u.id === me?.id,
            confirm: { title: t('admin.users.suspendTitle', { name: u.name }), consequence: t('admin.users.suspendConsequence'), destructive: true, confirmText: t('admin.common.suspend') },
            onClick: () => run(() => usersApi.action(u.id, 'suspend'), t('admin.common.suspendedDone')) },
          { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, hidden: !canUpdate || u.status !== 'suspended', onClick: () => run(() => usersApi.action(u.id, 'activate'), t('admin.common.activated')) },
        ]}
        emptyState={{ title: t('admin.users.emptyTitle'), description: t('admin.users.emptyText') }}
      />
      <RolesDialog user={rolesFor} onClose={() => setRolesFor(null)} />
    </Box>
  )
}
