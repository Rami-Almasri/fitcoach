import { Suspense, useMemo, useState } from 'react'
import { Box, Button, Chip, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import MailRoundedIcon from '@mui/icons-material/MailRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCanFn, useFeatureFn } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import PageHeader from '../../../components/display/PageHeader'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton, TableSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { GoalChip } from '../shared/ui'
import { PERSON_STATUS } from '../shared/constants'
import AssignCoachDialog from './AssignCoachDialog'
import { playerProfileSlots, sortedPlayerProfileTabs } from './profileTabs'
import usePlayerPortal from './usePlayerPortal'

/** Player profile used by both the admin (`/admin/players/:id`) and coach (`/coach/players/:id`) portals. */
export default function PlayerProfilePage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const can = useCanFn()
  const featureOn = useFeatureFn()
  const { formatRelative } = useFormat()
  const { portal, api, base } = usePlayerPortal()
  const [params, setParams] = useSearchParams()
  const [anchor, setAnchor] = useState(null)
  const [assignOpen, setAssignOpen] = useState(false)
  const q = useQuery({ queryKey: [portal, 'players', 'detail', id], queryFn: () => api.get(id) })

  const tabs = useMemo(
    () => sortedPlayerProfileTabs().filter((tb) => (!tb.portals || tb.portals.includes(portal)) && can(tb.permission) && featureOn(tb.feature)),
    [portal, can, featureOn],
  )
  const current = tabs.find((x) => x.key === params.get('tab')) || tabs[0]

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const p = q.data
  const refetch = () => {
    q.refetch()
    qc.invalidateQueries({ queryKey: [portal, 'players'] })
  }
  const run = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      refetch()
    } catch (e) {
      toast.error(e)
    }
  }
  const menu = [
    { key: 'assign', label: t('admin.players.assignCoach'), icon: <SportsRoundedIcon fontSize="small" />, show: can('players.assign_coach'), onClick: () => setAssignOpen(true) },
    { key: 'invite', label: t('admin.common.sendInvite'), icon: <MailRoundedIcon fontSize="small" />, show: portal === 'admin' && can('players.update'), onClick: () => run(() => api.action(p.id, 'invite'), t('admin.common.inviteSent')) },
    { key: 'suspend', label: t('admin.common.suspend'), icon: <BlockRoundedIcon fontSize="small" />, show: can('players.update') && p.status !== 'suspended',
      onClick: async () => (await confirm({ title: t('admin.players.suspendTitle', { name: p.name }), consequence: t('admin.players.suspendConsequence'), destructive: true, confirmText: t('admin.common.suspend') })) && run(() => api.action(p.id, 'suspend'), t('admin.common.suspendedDone')) },
    { key: 'activate', label: t('admin.common.activate'), icon: <CheckCircleRoundedIcon fontSize="small" />, show: can('players.update') && p.status === 'suspended', onClick: () => run(() => api.action(p.id, 'activate'), t('admin.common.activated')) },
    { key: 'delete', label: t('common.delete'), icon: <DeleteRoundedIcon fontSize="small" />, color: 'error', show: portal === 'admin' && can('players.delete'),
      onClick: async () => {
        if (!(await confirm({ title: t('admin.players.deleteTitle'), description: p.name, consequence: t('admin.players.deleteConsequence'), destructive: true }))) return
        try {
          await api.remove(p.id)
          toast.success(t('admin.common.deleted'))
          qc.invalidateQueries({ queryKey: [portal, 'players'] })
          navigate(base)
        } catch (e) {
          toast.error(e)
        }
      } },
  ].filter((a) => a.show)
  const Membership = playerProfileSlots.membership
  const TabComponent = current?.component

  return (
    <Box>
      <PageHeader title={p.name} sx={{ '& h1': { display: 'none' }, mb: 1.5 }} />
      <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 5, mb: 2.5, border: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.paper }}>
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: p.primary_goal?.color ? `radial-gradient(90% 140% at 100% 0%, ${alpha(p.primary_goal.color, 0.22)} 0%, transparent 55%), ${theme.fc.gradients.hero}` : theme.fc.gradients.hero }} />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }} sx={{ position: 'relative', p: { xs: 2.5, md: 3.5 } }}>
          <Box sx={{ position: 'relative', width: 'fit-content' }}>
            <UserAvatar user={p} size={104} />
            <Box sx={{ position: 'absolute', bottom: 4, insetInlineEnd: 4, width: 16, height: 16, borderRadius: '50%', border: `3px solid ${theme.fc.surface.paper}`, bgcolor: p.status === 'active' ? 'success.main' : p.status === 'suspended' ? 'error.main' : 'text.disabled' }} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="eyebrow" color="primary.main">{t('admin.players.player')}{p.experience_level ? ` · ${p.experience_level.name}` : ''}</Typography>
            <Typography variant="display2" component="h1" sx={{ mt: 0.5, wordBreak: 'break-word' }}>{p.name}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} alignItems="center" flexWrap="wrap" useFlexGap>
              <StatusChip status={p.status} map={PERSON_STATUS} size="medium" />
              <GoalChip goal={p.primary_goal} size="medium" />
              {(p.tags || []).map((tg) => <Chip key={tg} label={tg} size="small" variant="outlined" />)}
            </Stack>
            <Stack direction="row" spacing={2.5} sx={{ mt: 1.5, color: 'text.secondary' }} flexWrap="wrap" useFlexGap>
              <Stack direction="row" spacing={1} alignItems="center">
                <SportsRoundedIcon sx={{ fontSize: 18 }} />
                {p.coach ? (
                  <Typography variant="body2" component={portal === 'admin' ? RouterLink : 'span'} to={`/admin/coaches/${p.coach.id}`} sx={{ color: 'text.primary', fontWeight: 600, textDecoration: 'none' }}>{p.coach.name}</Typography>
                ) : (
                  <Typography variant="body2" color="warning.main" sx={{ fontWeight: 600 }}>{t('admin.players.noCoach')}</Typography>
                )}
              </Stack>
              <Typography variant="body2">{t('admin.players.lastActive', { when: p.last_activity_at ? formatRelative(p.last_activity_at) : t('admin.players.never') })}</Typography>
              {p.age != null && <Typography variant="body2">{t('admin.players.ageYears', { count: p.age })}</Typography>}
            </Stack>
          </Box>
          <Stack spacing={1.5} alignItems={{ md: 'flex-end' }}>
            <Box sx={{ minWidth: 200, p: 1.5, borderRadius: 3, border: `1px dashed ${theme.fc.borderStrong}`, bgcolor: alpha(theme.fc.surface.paper, 0.6) }}>
              {Membership ? (
                <Suspense fallback={null}><Membership player={p} portal={portal} /></Suspense>
              ) : (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CardMembershipRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{t('nav.membership')}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>—</Typography>
                  </Box>
                </Stack>
              )}
            </Box>
            <Stack direction="row" spacing={1}>
              {can('players.update') && <Button variant="contained" startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">{t('common.edit')}</Button>}
              {menu.length > 0 && (
                <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('common.more')} sx={{ border: 1, borderColor: 'divider' }}>
                  <MoreHorizRoundedIcon />
                </IconButton>
              )}
            </Stack>
          </Stack>
        </Stack>
      </Box>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {menu.map((a, i) => (
          <MenuItem key={a.key} divider={a.color !== 'error' && menu[i + 1]?.color === 'error'} onClick={() => { setAnchor(null); a.onClick() }} sx={a.color === 'error' ? { color: 'error.main' } : undefined}>
            <ListItemIcon sx={{ color: 'inherit' }}>{a.icon}</ListItemIcon>
            <ListItemText>{a.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
      <Tabs value={current?.key || false} onChange={(_, v) => setParams({ tab: v }, { replace: true })} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}>
        {tabs.map((tb) => <Tab key={tb.key} value={tb.key} label={t(tb.labelKey, { defaultValue: tb.key })} />)}
      </Tabs>
      {TabComponent && (
        <Suspense fallback={<TableSkeleton rows={5} columns={3} />}>
          <TabComponent key={current.key} player={p} portal={portal} api={api} refetch={refetch} />
        </Suspense>
      )}
      <AssignCoachDialog open={assignOpen} ids={[p.id]} names={[p.name]} current={p.coach} api={api} onClose={() => setAssignOpen(false)} onDone={refetch} />
    </Box>
  )
}
