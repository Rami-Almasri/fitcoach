import { useState } from 'react'
import { Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import GroupRoundedIcon from '@mui/icons-material/GroupRounded'
import KeyRoundedIcon from '@mui/icons-material/KeyRounded'
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { Badge } from '../shared/ui'

function DeleteRoleDialog({ role, roles, api, onClose, onDone }) {
  const { t } = useTranslation()
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const submit = async () => {
    setBusy(true)
    try {
      await api.remove(role.id, { data: { reassign_to: target || null } })
      onDone()
    } catch (e) {
      setError(e?.errors?.reassign_to?.[0] || e?.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={Boolean(role)} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" TransitionProps={{ onEnter: () => { setTarget(''); setError(null) } }}>
      <DialogTitle>{t('admin.roles.deleteTitle', { name: role?.name || '' })}</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>{t('admin.roles.reassignConsequence', { count: role?.users_count ?? 0 })}</Alert>
        <TextField select fullWidth label={t('admin.roles.reassignTo')} value={target} onChange={(e) => setTarget(e.target.value)} SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
          <option value="">—</option>
          {roles.filter((r) => r.id !== role?.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </TextField>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button variant="contained" color="error" onClick={submit} disabled={busy || !target}>{t('common.delete')}</Button>
      </DialogActions>
    </Dialog>
  )
}

function RoleCard({ role, base, onAction }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const accent = role.is_locked ? theme.palette.warning.main : theme.fc.brand.secondary
  return (
    <Card sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', cursor: 'pointer', transition: 'all .15s', '&:hover': { transform: 'translateY(-2px)', borderColor: alpha(accent, 0.45) } }} onClick={() => navigate(`${base}/${role.id}`)}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: accent, bgcolor: alpha(accent, 0.12), border: `1px solid ${alpha(accent, 0.25)}` }}>
          {role.is_locked ? <LockRoundedIcon fontSize="small" /> : <AdminPanelSettingsRoundedIcon fontSize="small" />}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" noWrap>{role.name}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 40 }}>{role.description || t('admin.roles.noDescription')}</Typography>
        </Box>
        <IconButton size="small" onClick={(e) => { e.stopPropagation(); setAnchor(e.currentTarget) }} aria-label={t('table.rowActions')}><MoreVertRoundedIcon fontSize="small" /></IconButton>
      </Stack>
      <Stack direction="row" spacing={2} sx={{ mt: 'auto', pt: 2 }} alignItems="center">
        <Tooltip title={t('admin.roles.usersCount')}><Stack direction="row" spacing={0.5} alignItems="center"><GroupRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} /><Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{role.users_count ?? 0}</Typography></Stack></Tooltip>
        <Tooltip title={t('admin.roles.permissionsCount')}><Stack direction="row" spacing={0.5} alignItems="center"><KeyRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} /><Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{role.permissions_count ?? 0}</Typography></Stack></Tooltip>
        <Box sx={{ flex: 1 }} />
        {role.is_locked && <Badge color="warning">{t('admin.roles.locked')}</Badge>}
      </Stack>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} onClick={(e) => e.stopPropagation()}>
        <MenuItem onClick={() => { setAnchor(null); navigate(`${base}/${role.id}`) }}><ListItemIcon><EditRoundedIcon fontSize="small" /></ListItemIcon><ListItemText>{t('common.edit')}</ListItemText></MenuItem>
        <MenuItem onClick={() => { setAnchor(null); onAction('duplicate', role) }}><ListItemIcon><ContentCopyRoundedIcon fontSize="small" /></ListItemIcon><ListItemText>{t('admin.roles.duplicate')}</ListItemText></MenuItem>
        <MenuItem disabled={role.is_locked} onClick={() => { setAnchor(null); onAction('delete', role) }} sx={{ color: 'error.main' }}><ListItemIcon sx={{ color: 'inherit' }}><DeleteRoundedIcon fontSize="small" /></ListItemIcon><ListItemText>{role.is_locked ? t('admin.roles.lockedNoDelete') : t('common.delete')}</ListItemText></MenuItem>
      </Menu>
    </Card>
  )
}

/** Card board of roles (gym roles or platform templates). */
export default function RolesBoard({ api, base, queryKey }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null)
  const q = useQuery({ queryKey: [...queryKey, 'list', 'all'], queryFn: () => api.list({ per_page: 100, sort: 'sort_order' }) })
  const roles = q.data?.data || []
  const visible = roles.filter((r) => !search || `${r.name} ${r.description || ''}`.toLowerCase().includes(search.toLowerCase()))
  const refresh = () => qc.invalidateQueries({ queryKey })

  const onAction = async (kind, role) => {
    try {
      if (kind === 'duplicate') {
        const copy = await api.action(role.id, 'duplicate', {})
        toast.success(t('admin.roles.duplicated'))
        refresh()
        if (copy?.id) navigate(`${base}/${copy.id}`)
      } else if (kind === 'delete') {
        if ((role.users_count ?? 0) > 0) return setDeleting(role)
        if (await confirm({ title: t('admin.roles.deleteTitle', { name: role.name }), description: role.description, destructive: true, consequence: t('admin.roles.deleteConsequence') })) {
          await api.remove(role.id)
          toast.success(t('admin.common.deleted'))
          refresh()
        }
      }
    } catch (e) {
      toast.error(e)
    }
    return undefined
  }

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
        <TextField size="small" placeholder={t('admin.roles.search')} value={search} onChange={(e) => setSearch(e.target.value)} sx={{ maxWidth: { sm: 320 } }} fullWidth />
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to={`${base}/new`}>{t('admin.roles.new')}</Button>
      </Stack>
      {q.isLoading && <CardsSkeleton count={6} height={150} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !visible.length && (
        <Card><EmptyState icon={<AdminPanelSettingsRoundedIcon />} title={search ? t('table.noResults') : t('admin.roles.emptyTitle')} description={search ? t('table.noResultsHint') : t('admin.roles.emptyText')} action={search ? undefined : { label: t('admin.roles.new'), to: `${base}/new`, component: RouterLink }} /></Card>
      )}
      <Grid container spacing={2}>
        {visible.map((r) => (
          <Grid key={r.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <RoleCard role={r} base={base} onAction={onAction} />
          </Grid>
        ))}
      </Grid>
      <DeleteRoleDialog role={deleting} roles={roles} api={api} onClose={() => setDeleting(null)} onDone={() => { setDeleting(null); toast.success(t('admin.common.deleted')); refresh() }} />
    </Box>
  )
}
