import { useEffect, useMemo, useState } from 'react'
import {
  Alert, Box, Button, Card, Checkbox, Chip, Collapse, Grid2 as Grid, IconButton, InputAdornment, LinearProgress, Stack, TextField, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import { useUnsavedChangesGuard } from '../../../components/form'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import { AdminPageHeader, Badge } from '../shared/ui'
import { permissionsApi, roleTemplatesApi, rolesApi } from '../api'

function GroupCard({ group, selected, onToggle, onToggleGroup, search, locked }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [open, setOpen] = useState(true)
  const perms = group.permissions.filter((p) => !search || `${p.name} ${p.description || ''}`.toLowerCase().includes(search))
  if (!perms.length) return null
  const toggleable = perms.filter((p) => p.grantable !== false || selected.has(p.name))
  const count = group.permissions.filter((p) => selected.has(p.name)).length
  const all = toggleable.length > 0 && toggleable.every((p) => selected.has(p.name))
  const some = toggleable.some((p) => selected.has(p.name))
  return (
    <Card sx={{ overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1.5, py: 1, bgcolor: count ? alpha(theme.palette.primary.main, 0.06) : theme.fc.surface.sunken, borderBottom: open ? `1px solid ${theme.fc.border}` : 0 }}>
        <Checkbox checked={all} indeterminate={!all && some} onChange={() => onToggleGroup(toggleable, !all)} disabled={locked && false} inputProps={{ 'aria-label': t('admin.roles.selectGroup') }} />
        <Typography sx={{ fontWeight: 700, flex: 1, textTransform: 'capitalize' }}>{t(`admin.roles.groups.${group.group}`, { defaultValue: group.group.replace(/_/g, ' ') })}</Typography>
        <Chip size="small" label={`${count}/${group.permissions.length}`} color={count ? 'primary' : 'default'} variant={count ? 'filled' : 'outlined'} className="fc-num" />
        <IconButton size="small" onClick={() => setOpen((o) => !o)} aria-label={t('shell.expand')} sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><ExpandMoreRoundedIcon fontSize="small" /></IconButton>
      </Stack>
      <Collapse in={open}>
        <Box sx={{ p: 0.75 }}>
          {perms.map((p) => {
            const disabled = p.grantable === false && !selected.has(p.name)
            return (
              <Box key={p.name} component="label" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 0.75, py: 0.25, borderRadius: 1.5, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, '&:hover': { bgcolor: disabled ? 'transparent' : 'action.hover' } }}>
                <Checkbox size="small" checked={selected.has(p.name)} disabled={disabled} onChange={() => onToggle(p.name)} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 550 }}>{p.description || p.name}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'ui-monospace, monospace' }}>{p.name}</Typography>
                </Box>
                {p.platform_only && <Tooltip title={t('admin.roles.platformOnlyTip')}><span><Badge color="error"><PublicRoundedIcon sx={{ fontSize: 11 }} />{t('admin.roles.platformOnly')}</Badge></span></Tooltip>}
                {disabled && !p.platform_only && <Tooltip title={t('admin.roles.notGrantable')}><LockRoundedIcon sx={{ fontSize: 14, color: 'text.disabled' }} /></Tooltip>}
              </Box>
            )
          })}
        </Box>
      </Collapse>
    </Card>
  )
}

export default function RoleEditorPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const qc = useQueryClient()
  const templates = location.pathname.startsWith('/admin/role-templates')
  const api = templates ? roleTemplatesApi : rolesApi
  const base = templates ? '/admin/role-templates' : '/admin/roles'
  const creating = !id
  const role = useQuery({ queryKey: ['admin', templates ? 'role-templates' : 'roles', 'detail', id], queryFn: () => api.get(id), enabled: !creating })
  const catalogue = useQuery({ queryKey: ['admin', 'permissions'], queryFn: permissionsApi.list, staleTime: 5 * 60 * 1000 })
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [initial, setInitial] = useState('')
  const [search, setSearch] = useState('')
  const [forbidden, setForbidden] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    if (creating) {
      setInitial(JSON.stringify({ name: '', description: '', perms: [] }))
      return
    }
    if (!role.data) return
    setName(role.data.name || '')
    setDescription(role.data.description || '')
    setSelected(new Set(role.data.permissions || []))
    setInitial(JSON.stringify({ name: role.data.name || '', description: role.data.description || '', perms: [...(role.data.permissions || [])].sort() }))
  }, [role.data, creating])

  const dirty = useMemo(() => initial && JSON.stringify({ name, description, perms: [...selected].sort() }) !== initial, [name, description, selected, initial])
  const groups = Array.isArray(catalogue.data) ? catalogue.data : []
  const total = groups.reduce((s, g) => s + g.permissions.length, 0)

  const m = useMutation({
    mutationFn: () => {
      const payload = { description: description || null, permissions: [...selected] }
      if (!role.data?.is_locked) payload.name = name
      return creating ? api.create(payload) : api.update(id, payload)
    },
    onSuccess: (saved) => {
      toast.success(t('admin.roles.saved'))
      setForbidden(null)
      setFieldErrors({})
      setInitial(JSON.stringify({ name, description, perms: [...selected].sort() }))
      qc.invalidateQueries({ queryKey: ['admin', templates ? 'role-templates' : 'roles'] })
      if (creating && saved?.id) setTimeout(() => navigate(`${base}/${saved.id}`, { replace: true }), 0)
    },
    onError: (e) => {
      if (e?.status === 403) {
        const list = e?.errors?.permissions
        setForbidden(Array.isArray(list) && list.length ? list : [e.message])
      } else if (e?.status === 422) {
        setFieldErrors(e.errors || {})
        if (e.errors?.permissions || Object.keys(e.errors || {}).some((k) => k.startsWith('permissions'))) setForbidden(Object.entries(e.errors).filter(([k]) => k.startsWith('permissions')).flatMap(([, v]) => v))
      } else toast.error(e)
    },
  })
  useUnsavedChangesGuard(Boolean(dirty) && !m.isPending)

  const duplicate = async () => {
    try {
      const copy = await api.action(id, 'duplicate', {})
      toast.success(t('admin.roles.duplicated'))
      qc.invalidateQueries({ queryKey: ['admin', templates ? 'role-templates' : 'roles'] })
      if (copy?.id) navigate(`${base}/${copy.id}`)
    } catch (e) {
      toast.error(e)
    }
  }

  if ((!creating && role.isLoading) || catalogue.isLoading) return <DetailSkeleton />
  if (role.isError || catalogue.isError) return <ErrorState error={role.error || catalogue.error} onRetry={() => { role.refetch(); catalogue.refetch() }} />
  const locked = Boolean(role.data?.is_locked)
  const toggle = (p) => setSelected((s) => {
    const n = new Set(s)
    if (n.has(p)) n.delete(p)
    else n.add(p)
    return n
  })
  const toggleGroup = (perms, on) => setSelected((s) => {
    const n = new Set(s)
    perms.forEach((p) => (on ? n.add(p.name) : n.delete(p.name)))
    return n
  })

  return (
    <Box>
      <AdminPageHeader
        switcher={false}
        eyebrow={templates ? t('admin.roles.templates') : t('nav.roles')}
        title={creating ? t('admin.roles.new') : role.data?.name}
        subtitle={t('admin.roles.editorSubtitle')}
        actions={!creating && <Button variant="outlined" color="inherit" startIcon={<ContentCopyRoundedIcon />} onClick={duplicate}>{t('admin.roles.duplicate')}</Button>}
      />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ position: { md: 'sticky' }, top: 88 }}>
            <Card sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                {locked && <Alert severity="warning" icon={<LockRoundedIcon />}>{t('admin.roles.lockedHint')}</Alert>}
                <TextField label={t('common.name')} value={name} onChange={(e) => setName(e.target.value)} required disabled={locked} error={Boolean(fieldErrors.name)} helperText={fieldErrors.name?.[0]} inputProps={{ maxLength: 100 }} />
                <TextField label={t('admin.common.description')} value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={2} error={Boolean(fieldErrors.description)} helperText={fieldErrors.description?.[0]} inputProps={{ maxLength: 255 }} />
                <Box>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.roles.permissionsCount')}</Typography>
                    <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{selected.size} / {total}</Typography>
                  </Stack>
                  <LinearProgress variant="determinate" value={total ? (selected.size / total) * 100 : 0} sx={{ mt: 1, height: 6, borderRadius: 3 }} />
                </Box>
                {!creating && <Typography variant="caption" color="text.secondary">{t('admin.roles.usedBy', { count: role.data?.users_count ?? 0 })}</Typography>}
                {forbidden && (
                  <Alert severity="error" onClose={() => setForbidden(null)}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.roles.forbiddenTitle')}</Typography>
                    {forbidden.map((f, i) => <Typography key={i} variant="caption" sx={{ display: 'block' }}>{f}</Typography>)}
                  </Alert>
                )}
                <Stack direction="row" spacing={1} justifyContent="flex-end">
                  <Button color="inherit" variant="outlined" onClick={() => navigate(base)}>{t('common.cancel')}</Button>
                  <Button variant="contained" onClick={() => m.mutate()} disabled={m.isPending || !name.trim() || (!dirty && !creating)}>{m.isPending ? t('common.saving') : t('common.save')}</Button>
                </Stack>
              </Stack>
            </Card>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <TextField
            fullWidth
            size="small"
            placeholder={t('admin.roles.searchPermissions')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ mb: 2 }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }}
          />
          <Box sx={{ columnCount: { xs: 1, lg: 2 }, columnGap: 16, '& > *': { breakInside: 'avoid', mb: 2 } }}>
            {groups.map((g) => (
              <Box key={g.group}>
                <GroupCard group={g} selected={selected} onToggle={toggle} onToggleGroup={toggleGroup} search={search.trim().toLowerCase()} locked={locked} />
              </Box>
            ))}
          </Box>
        </Grid>
      </Grid>
    </Box>
  )
}
