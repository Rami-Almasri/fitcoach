import { useState } from 'react'
import { Box, Card, Grid2 as Grid, InputAdornment, Stack, Switch, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import ToggleOnRoundedIcon from '@mui/icons-material/ToggleOnRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import StatCard from '../../../components/display/StatCard'
import { AdminPageHeader, Badge } from '../shared/ui'
import { humanize } from '../shared/constants'
import { featuresApi } from '../api'

/** Platform feature catalogue (super admin): default state for new gyms + global kill switch. */
export default function FeatureFlagsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const q = useQuery({ queryKey: ['admin', 'features'], queryFn: featuresApi.list, enabled: Boolean(user?.is_super_admin) })
  const m = useMutation({
    mutationFn: ({ id, data }) => featuresApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['admin', 'features'] })
      const prev = qc.getQueryData(['admin', 'features'])
      qc.setQueryData(['admin', 'features'], (old) => (Array.isArray(old) ? old.map((f) => (f.id === id ? { ...f, ...data } : f)) : old))
      return { prev }
    },
    onError: (e, _v, ctx) => {
      qc.setQueryData(['admin', 'features'], ctx?.prev)
      toast.error(e)
    },
    onSuccess: () => toast.success(t('admin.common.saved')),
    onSettled: () => qc.invalidateQueries({ queryKey: ['admin', 'features'] }),
  })

  if (!user?.is_super_admin) return <Navigate to="/admin" replace />
  const rows = (Array.isArray(q.data) ? q.data : q.data?.data || []).filter((f) => !search || `${f.name} ${f.key} ${f.description || ''}`.toLowerCase().includes(search.toLowerCase()))
  const groups = rows.reduce((acc, f) => ((acc[f.group || 'other'] = acc[f.group || 'other'] || []).push(f), acc), {})
  const all = Array.isArray(q.data) ? q.data : []

  return (
    <Box>
      <AdminPageHeader switcher={false} eyebrow={t('admin.common.platform')} title={t('nav.featureFlags')} subtitle={t('admin.features.subtitle')} />
      {q.isSuccess && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 4 }}><StatCard label={t('admin.features.total')} value={all.length} color="secondary" /></Grid>
          <Grid size={{ xs: 4 }}><StatCard label={t('admin.features.activeCount')} value={all.filter((f) => f.is_active).length} color="success" /></Grid>
          <Grid size={{ xs: 4 }}><StatCard label={t('admin.features.defaultOnCount')} value={all.filter((f) => f.default_enabled).length} color="primary" /></Grid>
        </Grid>
      )}
      <TextField size="small" fullWidth placeholder={t('admin.features.search')} value={search} onChange={(e) => setSearch(e.target.value)} sx={{ mb: 2, maxWidth: 420 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
      {q.isLoading && <CardsSkeleton count={6} height={110} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !rows.length && <Card><EmptyState icon={<ToggleOnRoundedIcon />} title={t('table.noResults')} /></Card>}
      <Stack spacing={3}>
        {Object.entries(groups).map(([g, list]) => (
          <Box key={g}>
            <Typography variant="eyebrow" color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>{t(`admin.features.groups.${g}`, { defaultValue: humanize(g) })}</Typography>
            <Grid container spacing={1.5}>
              {list.map((f) => (
                <Grid key={f.id} size={{ xs: 12, md: 6, xl: 4 }}>
                  <Card sx={{ p: 2, height: '100%', borderColor: f.is_active ? undefined : alpha(theme.palette.error.main, 0.3), opacity: f.is_active ? 1 : 0.8 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: f.is_active ? (f.default_enabled ? 'success.main' : 'warning.main') : 'error.main' }} />
                      <Typography sx={{ fontWeight: 700, flex: 1 }}>{f.name}</Typography>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'ui-monospace, monospace' }}>{f.key}</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, minHeight: 20 }}>{f.description || t('admin.features.noDescription')}</Typography>
                    <Stack direction="row" spacing={2} sx={{ mt: 1.5, pt: 1.5, borderTop: `1px solid ${theme.fc.border}` }}>
                      <Tooltip title={t('admin.features.activeHint')}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Switch size="small" checked={f.is_active} color="success" onChange={(e) => m.mutate({ id: f.id, data: { is_active: e.target.checked } })} />
                          <Typography variant="body2">{t('admin.features.available')}</Typography>
                        </Stack>
                      </Tooltip>
                      <Tooltip title={t('admin.features.defaultHint')}>
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                          <Switch size="small" checked={f.default_enabled} disabled={!f.is_active} onChange={(e) => m.mutate({ id: f.id, data: { default_enabled: e.target.checked } })} />
                          <Typography variant="body2">{t('admin.features.defaultOn')}</Typography>
                        </Stack>
                      </Tooltip>
                      {!f.is_active && <Badge color="error" sx={{ marginInlineStart: 'auto', alignSelf: 'center' }}>{t('admin.features.globallyOff')}</Badge>}
                    </Stack>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </Stack>
    </Box>
  )
}
