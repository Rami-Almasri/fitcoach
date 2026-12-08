import { useState } from 'react'
import { Box, Button, Card, CardActionArea, Grid2 as Grid, Pagination, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCan } from '../../../app/AuthProvider'
import DataTable from '../../../components/table/DataTable'
import useServerTable from '../../../components/table/useServerTable'
import FilterBar, { SearchInput } from '../../../components/table/FilterBar'
import PageHeader from '../../../components/display/PageHeader'
import StatusChip from '../../../components/display/StatusChip'
import UserAvatar from '../../../components/display/UserAvatar'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import useList from '../../../hooks/useList'
import { storageGet, storageSet } from '../../../utils/storage'
import { GoalChip, TagList } from '../shared/ui'
import { PERSON_STATUS } from '../shared/constants'
import { ActivityCell, usePlayerColumns, usePlayerFilters } from './PlayersListPage'
import { coachPlayersApi } from '../api'

function PlayerCard({ p, onClick }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const c = p.primary_goal?.color || theme.fc.brand.secondary
  return (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'hidden', transition: 'all .15s', '&:hover': { transform: 'translateY(-2px)', borderColor: alpha(c, 0.5) } }}>
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: `radial-gradient(120% 80% at 100% 0%, ${alpha(c, 0.16)} 0%, transparent 60%)` }} />
      <CardActionArea onClick={onClick} sx={{ p: 2, height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <UserAvatar user={p} size={48} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 700 }} noWrap>{p.name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap>{p.experience_level?.name || p.email}</Typography>
          </Box>
          <StatusChip status={p.status} map={PERSON_STATUS} dot={false} />
        </Stack>
        <Box sx={{ mt: 1.75 }}><GoalChip goal={p.primary_goal} /></Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 'auto', pt: 1.75 }}>
          <Typography variant="caption" color="text.secondary">{t('admin.players.lastActivity')}</Typography>
          <ActivityCell value={p.last_activity_at} />
        </Stack>
        {p.tags?.length > 0 && <Box sx={{ mt: 1 }}><TagList tags={p.tags} max={3} /></Box>}
      </CardActionArea>
    </Card>
  )
}

function GridView({ table, filters, onOpen, emptyAction }) {
  const { t } = useTranslation()
  const q = useList(['coach', 'players'], coachPlayersApi.list, { ...table.params, per_page: 24 })
  const rows = q.data?.data || []
  const meta = q.data?.meta || {}
  return (
    <Box>
      <Card sx={{ p: 2, mb: 2 }}>
        <Stack spacing={1.5}>
          <SearchInput value={table.search} onChange={table.setSearch} placeholder={t('admin.players.search')} />
          <FilterBar filters={filters} values={table.filters} onChange={table.setFilter} onReset={table.resetFilters} activeCount={table.activeFilterCount} />
        </Stack>
      </Card>
      {q.isLoading && <CardsSkeleton count={8} height={170} />}
      {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.isSuccess && !rows.length && (
        <Card><EmptyState icon={<GroupsRoundedIcon />} title={t('admin.players.coachEmptyTitle')} description={t('admin.players.coachEmptyText')} action={emptyAction} /></Card>
      )}
      <Grid container spacing={2}>
        {rows.map((p) => (
          <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4, xl: 3 }}>
            <PlayerCard p={p} onClick={() => onOpen(p)} />
          </Grid>
        ))}
      </Grid>
      {meta.last_page > 1 && (
        <Stack alignItems="center" sx={{ mt: 3 }}>
          <Pagination count={meta.last_page} page={meta.current_page || 1} onChange={(_, pg) => table.setPage(pg)} color="primary" />
        </Stack>
      )}
    </Box>
  )
}

/** Coach portal: "My players" with table/card-grid toggle. */
export default function CoachPlayersPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const canCreate = useCan('players.create')
  const viewAll = useCan('players.view_all')
  const filters = usePlayerFilters({ withCoach: false })
  const columns = usePlayerColumns({ withCoach: viewAll })
  const table = useServerTable({ filters, defaultSort: 'name' })
  const [view, setView] = useState(() => storageGet('fc_coach_players_view', 'grid'))
  const changeView = (_, v) => {
    if (!v) return
    setView(v)
    storageSet('fc_coach_players_view', v)
  }
  const emptyAction = canCreate ? { label: t('admin.players.new'), onClick: () => navigate('new') } : undefined

  return (
    <Box>
      <PageHeader
        title={t('admin.players.myPlayers')}
        subtitle={t('admin.players.myPlayersSubtitle')}
        actions={
          <>
            <ToggleButtonGroup size="small" exclusive value={view} onChange={changeView} aria-label={t('admin.players.view')}>
              <ToggleButton value="grid" aria-label={t('admin.players.gridView')}><Tooltip title={t('admin.players.gridView')}><GridViewRoundedIcon fontSize="small" /></Tooltip></ToggleButton>
              <ToggleButton value="table" aria-label={t('admin.players.tableView')}><Tooltip title={t('admin.players.tableView')}><ViewListRoundedIcon fontSize="small" /></Tooltip></ToggleButton>
            </ToggleButtonGroup>
            {canCreate && <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('admin.players.new')}</Button>}
          </>
        }
      />
      {view === 'grid' ? (
        <GridView table={table} filters={filters} onOpen={(p) => navigate(String(p.id))} emptyAction={emptyAction} />
      ) : (
        <DataTable
          table={table}
          queryKey={['coach', 'players']}
          fetcher={coachPlayersApi.list}
          filters={filters}
          columns={columns}
          searchPlaceholder={t('admin.players.search')}
          onRowClick={(r) => navigate(String(r.id))}
          emptyState={{ title: t('admin.players.coachEmptyTitle'), description: t('admin.players.coachEmptyText'), action: emptyAction }}
        />
      )}
    </Box>
  )
}
