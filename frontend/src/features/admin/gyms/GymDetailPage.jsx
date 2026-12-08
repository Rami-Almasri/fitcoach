import { useState } from 'react'
import { Box, Button, Grid2 as Grid, Stack, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography, alpha, useTheme } from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import LoginRoundedIcon from '@mui/icons-material/LoginRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import ManageAccountsRoundedIcon from '@mui/icons-material/ManageAccountsRounded'
import { Navigate, Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { gymContextStore } from '../../../api/client'
import { useAuth } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import SectionCard from '../../../components/display/SectionCard'
import StatCard from '../../../components/display/StatCard'
import StatusChip from '../../../components/display/StatusChip'
import KeyValueList from '../../../components/display/KeyValueList'
import ErrorState from '../../../components/feedback/ErrorState'
import EmptyState from '../../../components/feedback/EmptyState'
import { DetailSkeleton, TableSkeleton } from '../../../components/feedback/LoadingState'
import PageHeader from '../../../components/display/PageHeader'
import useFormat from '../../../hooks/useFormat'
import BrandPreview from '../shared/BrandPreview'
import { ReasonDialog } from '../shared/ui'
import { GYM_STATUS, WEEKDAYS, normalizeHours } from '../shared/constants'
import { countryName } from '../shared/fields'
import AuditTimeline from '../audit/AuditTimeline'
import { auditApi, gymsApi } from '../api'
import { GymLogo } from './GymsListPage'

const TABS = ['overview', 'features', 'branding', 'activity']

export function HoursList({ hours }) {
  const { t } = useTranslation()
  const h = normalizeHours(hours)
  return (
    <Stack spacing={0.5}>
      {WEEKDAYS.map((d) => (
        <Stack key={d} direction="row" justifyContent="space-between" sx={{ py: 0.5, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{t(`admin.days.${d}`)}</Typography>
          <Typography variant="body2" color={h[d].closed ? 'text.disabled' : 'text.primary'} className="fc-num">
            {h[d].closed ? t('admin.hours.closed') : `${h[d].open} – ${h[d].close}`}
          </Typography>
        </Stack>
      ))}
    </Stack>
  )
}

export function GymFeaturesPanel({ gymId }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['admin', 'gyms', 'features', gymId], queryFn: () => gymsApi.features(gymId) })
  const m = useMutation({
    mutationFn: ({ key, value }) => gymsApi.updateFeatures(gymId, { [key]: value }),
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'gyms', 'features', gymId] })
    },
    onError: (e) => toast.error(e),
  })
  if (q.isLoading) return <TableSkeleton rows={6} columns={3} />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const rows = Array.isArray(q.data) ? q.data : q.data?.features || []
  const groups = rows.reduce((acc, f) => ((acc[f.group || 'other'] = acc[f.group || 'other'] || []).push(f), acc), {})
  return (
    <Stack spacing={2.5}>
      <Typography variant="body2" color="text.secondary">{t('admin.features.overrideHint')}</Typography>
      {Object.entries(groups).map(([g, list]) => (
        <SectionCard key={g} title={t(`admin.features.groups.${g}`, { defaultValue: g.replace(/_/g, ' ') })} flush>
          {list.map((f) => {
            const val = f.override === null || f.override === undefined ? 'inherit' : f.override ? 'on' : 'off'
            return (
              <Stack key={f.key} direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} spacing={1.5} sx={{ px: 2.5, py: 1.5, borderTop: `1px solid ${theme.fc.border}` }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: f.enabled ? 'success.main' : 'text.disabled', boxShadow: f.enabled ? `0 0 0 3px ${alpha(theme.palette.success.main, 0.2)}` : 'none' }} />
                    <Typography sx={{ fontWeight: 650 }}>{f.name}</Typography>
                    {!f.is_active && <StatusChip status="inactive" dot={false} label={t('admin.features.globallyOff')} />}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {f.description || f.key} · {t('admin.features.defaultIs', { state: f.default_enabled ? t('admin.features.on') : t('admin.features.off') })}
                  </Typography>
                </Box>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={val}
                  disabled={m.isPending}
                  onChange={(_, v) => v && v !== val && m.mutate({ key: f.key, value: v === 'inherit' ? null : v === 'on' })}
                >
                  <ToggleButton value="inherit">{t('admin.features.inherit')}</ToggleButton>
                  <ToggleButton value="on" color="success">{t('admin.features.on')}</ToggleButton>
                  <ToggleButton value="off" color="error">{t('admin.features.off')}</ToggleButton>
                </ToggleButtonGroup>
              </Stack>
            )
          })}
        </SectionCard>
      ))}
    </Stack>
  )
}

export function GymHero({ gym, actions }) {
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  return (
    <Box sx={{ position: 'relative', borderRadius: 5, overflow: 'hidden', border: `1px solid ${theme.fc.border}`, mb: 3, bgcolor: theme.fc.surface.paper }}>
      <Box sx={{ height: { xs: 120, md: 180 }, background: gym.cover_url ? `url(${gym.cover_url}) center/cover` : theme.fc.gradients.hero, position: 'relative' }}>
        <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, transparent 30%, ${alpha(theme.fc.surface.paper, 0.95)} 100%)` }} />
      </Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-end' }} sx={{ px: { xs: 2, md: 3 }, pb: { xs: 2, md: 3 }, mt: { xs: -5, md: -7 }, position: 'relative' }}>
        <Box sx={{ p: 0.5, borderRadius: 3, bgcolor: theme.fc.surface.paper, width: 'fit-content', boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.2) }}>
          <GymLogo gym={gym} size={88} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h3" component="h1">{gym.name}</Typography>
            <StatusChip status={gym.status} map={GYM_STATUS} size="medium" />
          </Stack>
          <Stack direction="row" spacing={2} sx={{ mt: 0.75, color: 'text.secondary' }} flexWrap="wrap" useFlexGap>
            <Typography variant="body2">/{gym.slug}</Typography>
            {(gym.city || gym.country) && (
              <Stack direction="row" spacing={0.5} alignItems="center">
                <PlaceRoundedIcon sx={{ fontSize: 16 }} />
                <Typography variant="body2">{[gym.city, countryName(gym.country, i18n.language) || gym.country].filter(Boolean).join(', ')}</Typography>
              </Stack>
            )}
            <Typography variant="body2">{gym.timezone} · {gym.currency}</Typography>
          </Stack>
          {gym.status === 'suspended' && gym.suspension_reason && (
            <Typography variant="body2" color="error.main" sx={{ mt: 1 }}>{t('admin.gyms.suspendedBecause', { reason: gym.suspension_reason })}</Typography>
          )}
        </Box>
        {actions && <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>{actions}</Stack>}
      </Stack>
    </Box>
  )
}

export default function GymDetailPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDate, formatNumber } = useFormat()
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'overview'
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const q = useQuery({ queryKey: ['admin', 'gyms', 'detail', id], queryFn: () => gymsApi.get(id), enabled: Boolean(user?.is_super_admin) })

  if (!user?.is_super_admin) return <Navigate to="/admin/my-gym" replace />
  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const gym = q.data
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'gyms'] })
  }
  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(msg)
      refresh()
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }
  const enterGym = async () => {
    gymContextStore.set(String(gym.id))
    try {
      await refreshUser()
    } catch {
      /* ignore */
    }
    qc.invalidateQueries()
    navigate('/admin')
  }
  const del = async () => {
    const ok = await confirm({ title: t('admin.gyms.deleteTitle'), description: gym.name, consequence: t('admin.gyms.deleteConsequence'), destructive: true, typeToConfirm: gym.slug })
    if (ok) await run(() => gymsApi.remove(gym.id), t('admin.common.deleted')).then(() => navigate('/admin/gyms'))
  }
  const counts = gym.counts || {}
  const h = gym.business_hours

  return (
    <Box>
      <PageHeader title={gym.name} breadcrumbs={undefined} sx={{ '& h1': { display: 'none' }, mb: 1.5 }} />
      <GymHero
        gym={gym}
        actions={
          <>
            <Button variant="outlined" color="inherit" startIcon={<LoginRoundedIcon />} onClick={enterGym}>{t('admin.gyms.enter')}</Button>
            <Button variant="contained" startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">{t('common.edit')}</Button>
            {gym.status === 'suspended' ? (
              <Button color="success" variant="outlined" startIcon={<CheckCircleRoundedIcon />} disabled={busy} onClick={() => run(() => gymsApi.action(gym.id, 'activate'), t('admin.gyms.activated'))}>{t('admin.common.activate')}</Button>
            ) : (
              <Button color="error" variant="outlined" startIcon={<BlockRoundedIcon />} onClick={() => setSuspendOpen(true)}>{t('admin.common.suspend')}</Button>
            )}
            <Button color="error" startIcon={<DeleteRoundedIcon />} onClick={del} disabled={busy}>{t('common.delete')}</Button>
          </>
        }
      />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { key: 'coaches', icon: <SportsRoundedIcon />, color: 'secondary' },
          { key: 'players', icon: <GroupsRoundedIcon />, color: 'primary' },
          { key: 'active_players', icon: <BoltRoundedIcon />, color: 'success' },
          { key: 'users', icon: <ManageAccountsRoundedIcon />, color: 'info' },
        ].map((s) => (
          <Grid key={s.key} size={{ xs: 6, md: 3 }}>
            <StatCard label={t(`admin.totals.${s.key}`)} value={formatNumber(counts[s.key] ?? 0)} icon={s.icon} color={s.color} />
          </Grid>
        ))}
      </Grid>
      <Tabs value={tab} onChange={(_, v) => setParams({ tab: v }, { replace: true })} variant="scrollable" sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}>
        {TABS.map((k) => <Tab key={k} value={k} label={t(`admin.gyms.tabs.${k}`)} />)}
      </Tabs>
      {tab === 'overview' && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 7 }}>
            <SectionCard title={t('admin.gyms.sections.info')}>
              {gym.description && <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{gym.description}</Typography>}
              <KeyValueList
                columns={2}
                items={[
                  { label: t('auth.email'), value: gym.email },
                  { label: t('account.phone'), value: gym.phone },
                  { label: t('admin.social.website'), value: gym.website },
                  { label: t('admin.gyms.address'), value: gym.address },
                  { label: t('account.timezone'), value: gym.timezone },
                  { label: t('admin.gyms.currency'), value: gym.currency },
                  { label: t('admin.gyms.locale'), value: gym.locale?.toUpperCase() },
                  { label: t('common.createdAt'), value: formatDate(gym.created_at) },
                  { label: t('admin.gyms.trialEnds'), value: gym.trial_ends_at ? formatDate(gym.trial_ends_at) : null },
                ]}
              />
            </SectionCard>
            {gym.social_links && Object.values(gym.social_links).some(Boolean) && (
              <SectionCard title={t('admin.gyms.sections.social')} sx={{ mt: 2.5 }}>
                <KeyValueList items={Object.entries(gym.social_links).filter(([, v]) => v).map(([k, v]) => ({ label: t(`admin.social.${k}`, { defaultValue: k }), value: v }))} />
              </SectionCard>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <SectionCard title={t('admin.gyms.sections.hours')}>
              {h && Object.keys(h).length ? <HoursList hours={h} /> : <EmptyState compact title={t('admin.gyms.noHours')} />}
            </SectionCard>
          </Grid>
        </Grid>
      )}
      {tab === 'features' && <GymFeaturesPanel gymId={gym.id} />}
      {tab === 'branding' && (
        <SectionCard title={t('admin.gyms.tabs.branding')} subtitle={t('admin.branding.resolvedHint')}>
          <BrandPreview branding={gym.resolved_branding || gym.branding || {}} logoUrl={gym.logo_url} />
        </SectionCard>
      )}
      {tab === 'activity' && (
        <SectionCard title={t('admin.gyms.tabs.activity')}>
          <AuditTimeline queryKey={['admin', 'gyms', 'activity', gym.id]} fetcher={(p) => auditApi.list({ ...p, filter: { gym_id: gym.id } })} />
        </SectionCard>
      )}
      <ReasonDialog
        open={suspendOpen}
        required
        loading={busy}
        title={t('admin.gyms.suspendTitle', { name: gym.name })}
        description={t('admin.gyms.suspendConsequence')}
        confirmText={t('admin.common.suspend')}
        onClose={() => setSuspendOpen(false)}
        onSubmit={(reason) => run(() => gymsApi.action(gym.id, 'suspend', { reason }), t('admin.gyms.suspended')).then(() => setSuspendOpen(false))}
      />
    </Box>
  )
}
