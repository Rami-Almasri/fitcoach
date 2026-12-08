import { useEffect, useState } from 'react'
import {
  Box, Button, Chip, FormControlLabel, Grid2 as Grid, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Skeleton, Stack, Switch, ToggleButton,
  ToggleButtonGroup, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import UnarchiveRoundedIcon from '@mui/icons-material/UnarchiveRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import TableRowsRoundedIcon from '@mui/icons-material/TableRowsRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DataTable, EmptyState, ErrorState, PageHeader, StatusChip } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { storageGet, storageSet } from '../../../utils/storage'
import { plansApi } from '../api'
import { intervalLabel } from '../constants'
import PlanCard, { usePlanPrice } from '../components/PlanCard'
import PlanEditorDialog from './PlanEditorDialog'

const QK = ['admin', 'billing', 'plans']
const VIEW_KEY = 'fc_billing_plans_view'
const planState = (p) => (p.archived ? 'archived' : p.is_active ? 'active' : 'inactive')
const PLAN_STATE = { active: { color: 'success', labelKey: 'status.active' }, inactive: { color: 'default', labelKey: 'status.inactive' }, archived: { color: 'warning', labelKey: 'billing.plans.archived' } }

function usePlanActions() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: QK })
  const archive = async (p) => {
    const ok = await confirm({
      title: t('billing.plans.archiveTitle'),
      description: p.name,
      consequence: t('billing.plans.archiveConsequence'),
      destructive: true,
      confirmText: t('billing.plans.archive'),
    })
    if (!ok) return
    try {
      await plansApi.remove(p.id)
      toast.success(t('billing.plans.archivedMsg'))
      refresh()
    } catch (e) {
      toast.error(e)
    }
  }
  const restore = async (p) => {
    try {
      await plansApi.restore(p.id)
      toast.success(t('billing.plans.restoredMsg'))
      refresh()
    } catch (e) {
      toast.error(e)
    }
  }
  return { archive, restore, refresh }
}

function PlanMenu({ plan, onEdit, actions }) {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState(null)
  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('common.actions')} aria-haspopup="menu">
        <MoreVertRoundedIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {!plan.archived && (
          <MenuItem onClick={() => (setAnchor(null), onEdit(plan))}>
            <ListItemIcon><EditRoundedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('common.edit')}</ListItemText>
          </MenuItem>
        )}
        {plan.archived ? (
          <MenuItem onClick={() => (setAnchor(null), actions.restore(plan))}>
            <ListItemIcon><UnarchiveRoundedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('billing.plans.restore')}</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem onClick={() => (setAnchor(null), actions.archive(plan))} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'inherit' }}><ArchiveRoundedIcon fontSize="small" /></ListItemIcon>
            <ListItemText>{t('billing.plans.archive')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

function PlanBadges({ plan }) {
  const { t } = useTranslation()
  return (
    <>
      {plan.archived && <StatusChip status="archived" map={PLAN_STATE} />}
      {!plan.archived && !plan.is_active && <StatusChip status="inactive" map={PLAN_STATE} />}
      {!plan.archived && !plan.is_public && <Chip size="small" variant="outlined" label={t('billing.plans.hidden')} />}
    </>
  )
}

function SortablePlan({ plan, canManage, onEdit, actions, sortable }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: plan.id, disabled: !sortable })
  return (
    <Box ref={setNodeRef} sx={{ height: '100%', transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : 'auto', position: 'relative' }}>
      <PlanCard
        plan={plan}
        dimmed={plan.archived || !plan.is_active}
        sx={isDragging ? { boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.45), cursor: 'grabbing' } : undefined}
        badges={<PlanBadges plan={plan} />}
        topEnd={
          canManage && (
            <Stack direction="row" spacing={0.25} sx={{ mt: -0.5, marginInlineEnd: -1 }}>
              {sortable && (
                <Tooltip title={t('billing.plans.dragHint')}>
                  <IconButton size="small" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t('billing.plans.dragHint')} sx={{ cursor: 'grab', touchAction: 'none' }}>
                    <DragIndicatorRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              <PlanMenu plan={plan} onEdit={onEdit} actions={actions} />
            </Stack>
          )
        }
        footer={
          <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1.5, py: 1, borderRadius: 2.5, bgcolor: alpha(theme.palette.text.primary, 0.04) }}>
            <GroupsRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
              {t('billing.plans.activeMembers', { count: plan.active_memberships_count ?? 0 })}
            </Typography>
            {canManage && !plan.archived && (
              <Button size="small" onClick={() => onEdit(plan)} startIcon={<EditRoundedIcon fontSize="small" />}>
                {t('common.edit')}
              </Button>
            )}
          </Stack>
        }
      />
    </Box>
  )
}

function CardsView({ archived, canManage, onEdit, onCreate }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const actions = usePlanActions()
  const query = useQuery({ queryKey: [...QK, 'cards', { archived }], queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order', archived: archived ? 1 : undefined }) })
  const [items, setItems] = useState([])
  useEffect(() => setItems(query.data?.data || []), [query.data])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const reorder = useMutation({
    mutationFn: (ids) => plansApi.reorder(ids),
    onSuccess: () => {
      toast.success(t('billing.plans.reorderedMsg'))
      qc.invalidateQueries({ queryKey: QK })
    },
    onError: (e) => {
      toast.error(e)
      setItems(query.data?.data || [])
    },
  })

  if (query.isLoading) {
    return (
      <Grid container spacing={2.5}>
        {[0, 1, 2].map((i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Skeleton variant="rounded" height={420} sx={{ borderRadius: 5 }} />
          </Grid>
        ))}
      </Grid>
    )
  }
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />
  if (!items.length) {
    return (
      <EmptyState
        icon={<WorkspacePremiumRoundedIcon />}
        title={t('billing.plans.empty')}
        description={t('billing.plans.emptyText')}
        action={canManage ? { label: t('billing.plans.new'), onClick: onCreate, icon: <AddRoundedIcon /> } : undefined}
      />
    )
  }

  const sortable = canManage && !archived
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = items.findIndex((p) => p.id === active.id)
    const to = items.findIndex((p) => p.id === over.id)
    const next = arrayMove(items, from, to)
    setItems(next)
    reorder.mutate(next.map((p) => p.id))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((p) => p.id)} strategy={rectSortingStrategy}>
        <Grid container spacing={2.5} sx={{ pt: 1.5 }}>
          {items.map((p) => (
            <Grid key={p.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <SortablePlan plan={p} canManage={canManage} onEdit={onEdit} actions={actions} sortable={sortable} />
            </Grid>
          ))}
        </Grid>
      </SortableContext>
    </DndContext>
  )
}

function TableView({ archived, canManage, onEdit, onCreate }) {
  const { t } = useTranslation()
  const price = usePlanPrice()
  const actions = usePlanActions()
  return (
    <DataTable
      queryKey={[...QK, 'table']}
      fetcher={plansApi.list}
      defaultSort="sort_order"
      extraParams={archived ? { archived: 1 } : undefined}
      columns={[
        { field: 'name', headerName: t('common.name'), primary: true, render: (p) => (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.name}</Typography>
            <Typography variant="caption" color="text.secondary">{intervalLabel(t, p)}</Typography>
          </Box>
        ) },
        { field: 'price', headerName: t('billing.common.price'), sortable: true, align: 'right', render: (p) => <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{price(p.price, p.currency)}</Typography> },
        { field: 'active_memberships_count', headerName: t('billing.memberships.title'), align: 'right', render: (p) => <Typography variant="body2" className="fc-num">{p.active_memberships_count ?? 0}</Typography> },
        { field: 'is_public', headerName: t('billing.plans.public'), hideOnMobile: true, render: (p) => (p.is_public ? t('common.yes') : t('common.no')) },
        { field: 'status', headerName: t('common.status'), render: (p) => <StatusChip status={planState(p)} map={PLAN_STATE} /> },
      ]}
      filters={[
        { key: 'is_active', type: 'boolean', label: t('billing.plans.fields.isActive') },
        { key: 'is_public', type: 'boolean', label: t('billing.plans.fields.isPublic') },
        { key: 'billing_interval', type: 'select', label: t('billing.plans.fields.interval'), options: ['one_time', 'day', 'week', 'month', 'year'].map((i) => ({ value: i, label: t(`billing.interval.unit.${i}`) })) },
      ]}
      rowActions={(p) => [
        { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => onEdit(p), hidden: !canManage || p.archived },
        { key: 'restore', label: t('billing.plans.restore'), icon: <UnarchiveRoundedIcon fontSize="small" />, onClick: () => actions.restore(p), hidden: !canManage || !p.archived },
        { key: 'archive', label: t('billing.plans.archive'), icon: <ArchiveRoundedIcon fontSize="small" />, color: 'error', divider: true, onClick: () => actions.archive(p), hidden: !canManage || p.archived },
      ]}
      onRowClick={canManage ? (p) => !p.archived && onEdit(p) : undefined}
      emptyState={{ icon: <WorkspacePremiumRoundedIcon />, title: t('billing.plans.empty'), description: t('billing.plans.emptyText'), action: canManage ? { label: t('billing.plans.new'), onClick: onCreate } : undefined }}
    />
  )
}

/** Admin › Membership plans: pricing-page cards (drag to reorder) or a table. */
export default function MembershipPlansPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const canManage = useCan('memberships.manage')
  const [view, setView] = useState(() => storageGet(VIEW_KEY) || 'cards')
  const [archived, setArchived] = useState(false)
  const [editing, setEditing] = useState(null) // null | {} | plan

  const changeView = (_, v) => {
    if (!v) return
    setView(v)
    storageSet(VIEW_KEY, v)
  }

  return (
    <>
      <PageHeader
        title={t('billing.plans.title')}
        subtitle={t('billing.plans.subtitle')}
        actions={
          <>
            <ToggleButtonGroup size="small" value={view} exclusive onChange={changeView} aria-label={t('billing.plans.title')}>
              <ToggleButton value="cards" aria-label={t('billing.plans.cards')}>
                <GridViewRoundedIcon fontSize="small" sx={{ marginInlineEnd: 0.75 }} />
                {t('billing.plans.cards')}
              </ToggleButton>
              <ToggleButton value="table" aria-label={t('billing.plans.table')}>
                <TableRowsRoundedIcon fontSize="small" sx={{ marginInlineEnd: 0.75 }} />
                {t('billing.plans.table')}
              </ToggleButton>
            </ToggleButtonGroup>
            {canManage && (
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setEditing({})}>
                {t('billing.plans.new')}
              </Button>
            )}
          </>
        }
      >
        <FormControlLabel control={<Switch size="small" checked={archived} onChange={(e) => setArchived(e.target.checked)} />} label={<Typography variant="body2">{t('billing.plans.showArchived')}</Typography>} />
      </PageHeader>

      {view === 'cards' ? (
        <CardsView archived={archived} canManage={canManage} onEdit={setEditing} onCreate={() => setEditing({})} />
      ) : (
        <TableView archived={archived} canManage={canManage} onEdit={setEditing} onCreate={() => setEditing({})} />
      )}

      <PlanEditorDialog
        open={Boolean(editing)}
        plan={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null)
          qc.invalidateQueries({ queryKey: QK })
        }}
      />
    </>
  )
}
