import { useState } from 'react'
import { Box, Button, Card, Chip, Grid2 as Grid, IconButton, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import HandymanRoundedIcon from '@mui/icons-material/HandymanRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import TableRowsRoundedIcon from '@mui/icons-material/TableRowsRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DataTable, EmptyState, ErrorState, PageHeader, SearchInput, StatusChip } from '../../../components'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { storageGet, storageSet } from '../../../utils/storage'
import { equipmentApi } from '../lib/api'
import SortableList from '../components/SortableList'
import { ACTIVE_MAP, activeStatus, useLookupRowActions } from './LookupAdminPage'
import { LookupDialog, TrashedToggle, useLookupRefresh } from './lookups'
import { ScopeBadge } from './shared'

const VIEW_KEY = 'fc_equipment_view'

function EquipmentImage({ row, size }) {
  const theme = useTheme()
  return (
    <Box sx={{ position: 'relative', aspectRatio: size ? '1 / 1' : '4 / 3', width: size, flexShrink: 0, borderRadius: size ? 2 : 0, overflow: 'hidden', bgcolor: theme.fc.surface.sunken }}>
      {row.image_url ? (
        <Box component="img" src={row.image_url} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: `radial-gradient(80% 80% at 30% 20%, ${alpha(theme.fc.brand.secondary, 0.25)}, transparent 70%)`, color: 'text.secondary' }}>
          <HandymanRoundedIcon sx={{ fontSize: size ? 18 : 40, opacity: 0.7 }} />
        </Box>
      )}
    </Box>
  )
}

function EquipmentGrid({ search, trashed, onEdit }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const queryKey = ['admin', 'lookups', 'equipment', 'grid', search, trashed]
  const refresh = useLookupRefresh(['admin', 'lookups', 'equipment'])
  const query = useQuery({ queryKey, queryFn: () => equipmentApi.list({ per_page: 100, sort: 'sort_order', search: search || undefined, trashed: trashed ? 1 : undefined }) })
  const rows = query.data?.data || []
  const reorder = useMutation({
    mutationFn: (next) => equipmentApi.reorder(next.filter((r) => r.can_edit !== false).map((r) => r.id)),
    onMutate: (next) => qc.setQueryData(queryKey, (old) => ({ ...old, data: next })),
    onSuccess: () => (toast.success(t('exercises.lookups.reordered')), refresh()),
    onError: (e) => (toast.error(e), refresh()),
  })
  const act = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      refresh()
    } catch (e) {
      toast.error(e)
    }
  }
  const glass = { bgcolor: alpha(theme.palette.background.paper, 0.85), '&:hover': { bgcolor: theme.palette.background.paper } }

  if (query.isLoading)
    return (
      <Grid container spacing={2}>
        {Array.from({ length: 8 }).map((_, i) => (
          <Grid key={i} size={{ xs: 6, sm: 4, md: 3, xl: 2 }}>
            <Card>
              <Skeleton variant="rectangular" sx={{ aspectRatio: '4 / 3', height: 'auto' }} />
              <Box sx={{ p: 1.5 }}>
                <Skeleton width="70%" />
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>
    )
  if (query.isError)
    return (
      <Card>
        <ErrorState error={query.error} onRetry={query.refetch} />
      </Card>
    )
  if (!rows.length)
    return (
      <Card>
        <EmptyState icon={<HandymanRoundedIcon />} title={t('exercises.lookups.equipment.empty')} description={t('exercises.lookups.equipment.emptyText')} action={{ label: t('exercises.lookups.equipment.new'), onClick: () => onEdit({}) }} />
      </Card>
    )

  return (
    <SortableList
      grid
      gap={2}
      sx={{ gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))', xl: 'repeat(6, minmax(0, 1fr))' } }}
      items={rows}
      disabled={(r) => r.can_edit === false || Boolean(search) || Boolean(r.deleted_at)}
      onReorder={(next) => reorder.mutate(next)}
      renderItem={(r, handle) => (
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', opacity: r.deleted_at ? 0.55 : 1, '&:hover': { borderColor: theme.fc.borderStrong }, '&:hover .fc-eq-actions': { opacity: 1 } }}>
          <Box sx={{ position: 'relative' }}>
            <EquipmentImage row={r} />
            {handle && <Box sx={{ position: 'absolute', top: 6, insetInlineStart: 6, borderRadius: 2, backdropFilter: 'blur(6px)', ...glass }}>{handle}</Box>}
            <Stack className="fc-eq-actions" direction="row" spacing={0.5} sx={{ position: 'absolute', top: 6, insetInlineEnd: 6, opacity: { xs: 1, md: 0 }, transition: 'opacity .15s' }}>
              {r.can_edit !== false && !r.deleted_at && (
                <>
                  <Tooltip title={t('common.edit')}>
                    <IconButton size="small" onClick={() => onEdit(r)} sx={glass} aria-label={t('common.edit')}>
                      <EditRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={t('common.delete')}>
                    <IconButton
                      size="small"
                      color="error"
                      aria-label={t('common.delete')}
                      onClick={async () => (await confirm({ title: t('common.delete'), description: r.name, destructive: true })) && act(() => equipmentApi.remove(r.id), t('exercises.lookups.deleted'))}
                      sx={glass}
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              )}
              {r.can_edit !== false && r.deleted_at && (
                <Tooltip title={t('common.restore')}>
                  <IconButton size="small" onClick={() => act(() => equipmentApi.restore(r.id), t('exercises.lookups.restored'))} sx={glass} aria-label={t('common.restore')}>
                    <RestoreRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          </Box>
          <Stack spacing={0.75} sx={{ p: 1.5, flex: 1 }}>
            <Typography variant="subtitle2" sx={{ lineHeight: 1.3 }}>
              {r.name}
            </Typography>
            <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" alignItems="center">
              {r.weight_applicable && <Chip size="small" icon={<FitnessCenterRoundedIcon />} label={t('exercises.lookups.equipment.loaded')} />}
              {(!r.is_active || r.deleted_at) && <StatusChip status={activeStatus(r)} map={ACTIVE_MAP} />}
              <ScopeBadge row={r} compact />
            </Stack>
          </Stack>
        </Card>
      )}
    />
  )
}

/** Admin → equipment: image card grid (drag to reorder) with a table toggle. */
export default function EquipmentPage() {
  const { t } = useTranslation()
  const [view, setViewState] = useState(() => storageGet(VIEW_KEY) || 'grid')
  const [dialog, setDialog] = useState(null)
  const [trashed, setTrashed] = useState(false)
  const [search, setSearch] = useState('')
  const queryKey = ['admin', 'lookups', 'equipment']
  const refresh = useLookupRefresh(queryKey)
  const rowActions = useLookupRowActions({ api: equipmentApi, queryKey, onEdit: setDialog })
  const setView = (v) => {
    if (!v) return
    setViewState(v)
    storageSet(VIEW_KEY, v)
  }

  return (
    <>
      <PageHeader
        title={t('exercises.lookups.equipment.title')}
        subtitle={t('exercises.lookups.equipment.subtitle')}
        actions={
          <>
            <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => setView(v)}>
              <ToggleButton value="grid" aria-label={t('exercises.lookups.cardView')} sx={{ px: 1.5 }}>
                <GridViewRoundedIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="table" aria-label={t('exercises.lookups.tableView')} sx={{ px: 1.5 }}>
                <TableRowsRoundedIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>
              {t('exercises.lookups.equipment.new')}
            </Button>
          </>
        }
      />
      {view === 'grid' ? (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 2 }}>
            <SearchInput value={search} onChange={setSearch} />
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                {t('exercises.lookups.dragToReorder')}
              </Typography>
              <TrashedToggle checked={trashed} onChange={setTrashed} />
            </Stack>
          </Stack>
          <EquipmentGrid search={search} trashed={trashed} onEdit={setDialog} />
        </>
      ) : (
        <DataTable
          queryKey={queryKey}
          fetcher={equipmentApi.list}
          defaultSort="sort_order"
          extraParams={trashed ? { trashed: 1 } : undefined}
          toolbarActions={<TrashedToggle checked={trashed} onChange={setTrashed} />}
          columns={[
            {
              field: 'name',
              headerName: t('exercises.lookups.fields.name'),
              sortable: true,
              primary: true,
              render: (r) => (
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <EquipmentImage row={r} size={40} />
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 650 }}>
                      {r.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {r.slug}
                    </Typography>
                  </Box>
                </Stack>
              ),
            },
            { field: 'weight_applicable', headerName: t('exercises.lookups.fields.weightApplicable'), hideOnMobile: true, render: (r) => (r.weight_applicable ? t('common.yes') : t('common.no')) },
            { field: 'is_active', headerName: t('common.status'), render: (r) => <StatusChip status={activeStatus(r)} map={ACTIVE_MAP} /> },
            { field: 'is_global', key: 'scope', headerName: t('exercises.admin.scope'), hideOnMobile: true, render: (r) => <ScopeBadge row={r} /> },
          ]}
          filters={[{ key: 'is_active', type: 'boolean', label: t('exercises.lookups.fields.active') }]}
          rowActions={rowActions}
          onRowClick={(r) => r.can_edit !== false && !r.deleted_at && setDialog(r)}
          emptyState={{ icon: <HandymanRoundedIcon />, title: t('exercises.lookups.equipment.empty'), description: t('exercises.lookups.equipment.emptyText'), action: { label: t('exercises.lookups.equipment.new'), onClick: () => setDialog({}) } }}
        />
      )}
      <LookupDialog
        kind="equipment"
        api={equipmentApi}
        row={dialog}
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        onSaved={() => {
          setDialog(null)
          refresh()
        }}
      />
    </>
  )
}
