import { Box, Button, Chip, Grid2 as Grid, IconButton, Menu, MenuItem, ListItemIcon, ListItemText, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useState } from 'react'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded'
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatCard from '../../../components/display/StatCard'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import KeyValueList from '../../../components/display/KeyValueList'
import RingProgress from '../../../components/display/RingProgress'
import DataTable from '../../../components/table/DataTable'
import ErrorState from '../../../components/feedback/ErrorState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { AvailabilityView } from '../shared/editors'
import { Badge, GoalChip, humanizeStat } from '../shared/ui'
import { PERSON_STATUS } from '../shared/constants'
import { useCoachActions } from './CoachesListPage'
import { coachesApi } from '../api'

const CORE_STATS = ['assigned_players', 'active_players', 'new_players_30d', 'max_clients', 'capacity_percent', 'at_capacity']

export default function CoachDetailPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const { formatDate, formatNumber, formatRelative } = useFormat()
  const canUpdate = useCan('coaches.update')
  const actionsFor = useCoachActions()
  const [anchor, setAnchor] = useState(null)
  const q = useQuery({ queryKey: ['admin', 'coaches', 'detail', id], queryFn: () => coachesApi.get(id) })

  if (q.isLoading) return <DetailSkeleton />
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />
  const c = q.data
  const s = c.stats || {}
  const extraStats = Object.entries(s).filter(([k, v]) => !CORE_STATS.includes(k) && (typeof v === 'number' || typeof v === 'string'))
  const menu = actionsFor(c, { onDeleted: () => navigate('/admin/coaches') }).filter((a) => !a.hidden)
  const runMenu = async (a) => {
    setAnchor(null)
    if (a.confirm && !(await confirm(a.confirm))) return
    try {
      await a.onClick()
      q.refetch()
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <Box>
      <PageHeader title={c.name} sx={{ '& h1': { display: 'none' }, mb: 1.5 }} />
      <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 5, p: { xs: 2.5, md: 3.5 }, mb: 3, border: `1px solid ${alpha(theme.fc.brand.secondary, 0.25)}`, background: theme.fc.gradients.hero }}>
        <Box aria-hidden sx={{ position: 'absolute', insetInlineEnd: -60, top: -60, width: 240, height: 240, borderRadius: '50%', border: `24px solid ${alpha(theme.fc.brand.primary, 0.08)}` }} />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }} sx={{ position: 'relative' }}>
          <UserAvatar user={c} size={96} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="eyebrow" color="primary.main">{t('admin.coaches.coach')}</Typography>
            <Typography variant="display2" component="h1" sx={{ mt: 0.5 }}>{c.name}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center" flexWrap="wrap" useFlexGap>
              <StatusChip status={c.status} map={PERSON_STATUS} size="medium" />
              {c.specialization && <Chip size="small" label={c.specialization} />}
              {c.is_public && <Badge color="info">{t('admin.coaches.public')}</Badge>}
              {!c.accepts_new_clients && <Badge color="warning">{t('admin.coaches.closed')}</Badge>}
              {(c.roles || []).map((r) => <Badge key={r.id}>{r.name}</Badge>)}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{c.email}{c.phone ? ` · ${c.phone}` : ''}</Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            {canUpdate && <Button variant="contained" startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">{t('common.edit')}</Button>}
            {menu.length > 0 && (
              <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('common.more')} sx={{ border: 1, borderColor: 'divider' }}>
                <MoreHorizRoundedIcon />
              </IconButton>
            )}
          </Stack>
        </Stack>
        <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
          {menu.map((a) => (
            <MenuItem key={a.key} onClick={() => runMenu(a)} sx={a.color === 'error' ? { color: 'error.main' } : undefined}>
              <ListItemIcon sx={{ color: 'inherit' }}>{a.icon}</ListItemIcon>
              <ListItemText>{a.label}</ListItemText>
            </MenuItem>
          ))}
        </Menu>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <SectionCard sx={{ height: '100%' }}>
            <Stack direction="row" spacing={2.5} alignItems="center">
              <RingProgress value={s.capacity_percent ?? 0} size={110} label={s.capacity_percent != null ? `${s.capacity_percent}%` : '∞'} caption={t('admin.coaches.capacity')} color={s.at_capacity ? theme.palette.error.main : undefined} />
              <Box>
                <Typography variant="h5">{s.assigned_players ?? 0} / {s.max_clients || '∞'}</Typography>
                <Typography variant="body2" color="text.secondary">{s.at_capacity ? t('admin.coaches.atCapacity') : t('admin.coaches.hasRoom')}</Typography>
              </Box>
            </Stack>
          </SectionCard>
        </Grid>
        {[
          { key: 'assigned_players', icon: <GroupsRoundedIcon />, color: 'primary' },
          { key: 'active_players', icon: <BoltRoundedIcon />, color: 'success' },
          { key: 'new_players_30d', icon: <PersonAddAlt1RoundedIcon />, color: 'secondary' },
        ].map((x) => (
          <Grid key={x.key} size={{ xs: 12, sm: 4, md: 8 / 3 }}>
            <StatCard label={t(`admin.coaches.stats.${x.key}`)} value={formatNumber(s[x.key] ?? 0)} icon={x.icon} color={x.color} />
          </Grid>
        ))}
        {extraStats.map(([k, v]) => (
          <Grid key={k} size={{ xs: 6, md: 3 }}>
            <StatCard label={humanizeStat(t, k)} value={typeof v === 'number' ? formatNumber(v) : v} icon={<SpeedRoundedIcon />} color="info" />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2.5}>
            <DataTable
              title={t('admin.coaches.assignedPlayers')}
              urlKey="cp"
              queryKey={['admin', 'coaches', id, 'players']}
              fetcher={(p, ctx) => coachesApi.players(id, p, ctx)}
              defaultSort="name"
              columns={[
                { field: 'name', headerName: t('common.name'), sortable: true, primary: true, render: (r) => <UserAvatar user={r} showName subtitle={r.email} /> },
                { field: 'primary_goal', headerName: t('admin.players.goal'), render: (r) => <GoalChip goal={r.primary_goal} /> },
                { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={PERSON_STATUS} /> },
                { field: 'last_activity_at', headerName: t('admin.players.lastActivity'), sortable: true, hideOnMobile: true, render: (r) => (r.last_activity_at ? formatRelative(r.last_activity_at) : '—') },
              ]}
              onRowClick={(r) => navigate(`/admin/players/${r.id}`)}
              emptyState={{ title: t('admin.coaches.noPlayers'), description: t('admin.coaches.noPlayersText') }}
            />
            <SectionCard icon={<ScheduleRoundedIcon fontSize="small" />} title={t('admin.coaches.sections.availability')}>
              <AvailabilityView availability={c.availability} />
            </SectionCard>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            <SectionCard title={t('admin.coaches.about')}>
              {c.bio && <Typography variant="body2" sx={{ mb: 2, whiteSpace: 'pre-line' }}>{c.bio}</Typography>}
              <KeyValueList
                dense
                items={[
                  { label: t('admin.coaches.yearsExperience'), value: c.years_experience },
                  { label: t('admin.coaches.hireDate'), value: c.hire_date ? formatDate(c.hire_date) : null },
                  { label: t('admin.coaches.maxClients'), value: c.max_clients },
                  { label: t('common.createdAt'), value: formatDate(c.created_at) },
                  ...Object.entries(c.custom_fields || {}).map(([k, v]) => ({ label: humanizeStat(t, k), value: Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? t('common.yes') : t('common.no')) : v })),
                  ...Object.entries(c.social_links || {}).filter(([, v]) => v).map(([k, v]) => ({ label: t(`admin.social.${k}`, { defaultValue: k }), value: v })),
                ]}
              />
            </SectionCard>
            <SectionCard icon={<WorkspacePremiumRoundedIcon fontSize="small" />} title={t('admin.coaches.sections.certifications')}>
              {c.certifications?.length ? (
                <Stack spacing={1}>
                  {c.certifications.map((x, i) => (
                    <Box key={i} sx={{ p: 1.25, borderRadius: 2.5, border: `1px solid ${theme.fc.border}` }}>
                      <Typography variant="body2" sx={{ fontWeight: 650 }}>{x.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{[x.issuer, x.year].filter(Boolean).join(' · ')}</Typography>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">{t('admin.coaches.noCertifications')}</Typography>
              )}
            </SectionCard>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  )
}
