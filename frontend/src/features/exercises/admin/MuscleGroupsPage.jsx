import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, Card, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, LinearProgress, ListItemIcon, ListItemText,
  Menu, MenuItem, Skeleton, Stack, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import SubdirectoryArrowRightRoundedIcon from '@mui/icons-material/SubdirectoryArrowRightRounded'
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded'
import UnfoldLessRoundedIcon from '@mui/icons-material/UnfoldLessRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SearchInput, StatusChip, flipInRtl } from '../../../components'
import { FormColorPicker, FormImageUpload, FormNumberField, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { muscleGroupsApi } from '../lib/api'
import SortableList from '../components/SortableList'
import { ACTIVE_MAP, activeStatus } from './LookupAdminPage'
import { TrashedToggle, saveWithImage, useLookupRefresh } from './lookups'
import { ScopeBadge, Swatch, tr } from './shared'

const REGIONS = ['upper_body', 'lower_body', 'core', 'full_body']
const BODY_SIDES = ['front', 'back', 'both']
const QUERY_KEY = ['admin', 'lookups', 'muscles']

function buildTree(rows) {
  const ids = new Set(rows.map((r) => r.id))
  const byParent = {}
  rows.forEach((r) => {
    const p = r.parent_id && ids.has(r.parent_id) ? r.parent_id : 0
    ;(byParent[p] ||= []).push(r)
  })
  const sort = (list) => [...list].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
  const attach = (r) => ({ ...r, children: sort(byParent[r.id] || []).map(attach) })
  return sort(byParent[0] || []).map(attach)
}

function descendantsOf(node) {
  return (node.children || []).flatMap((c) => [c.id, ...descendantsOf(c)])
}

function MuscleDialog({ open, row, parentId, rows, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const isEdit = Boolean(row?.id)
  const detail = useQuery({ queryKey: ['admin', 'lookup', 'muscle', row?.id], queryFn: () => muscleGroupsApi.get(row.id), enabled: open && isEdit })
  const defaults = useMemo(() => {
    const d = detail.data || row || {}
    return {
      name: tr(d, 'name'),
      description: tr(d, 'description'),
      slug: d.slug || '',
      parent_id: d.parent_id ?? parentId ?? '',
      region: d.region || '',
      body_side: d.body_side || 'front',
      color: d.color || '',
      model_identifier: d.model_identifier || '',
      recovery_hours: d.recovery_hours ?? '',
      image: d.anatomy_image_url || null,
      is_active: d.is_active ?? true,
    }
  }, [detail.data, row, parentId])
  const { control, handleSubmit, setError, reset } = useForm({ defaultValues: defaults })
  useEffect(() => {
    if (open) reset(defaults)
  }, [open, defaults, reset])
  const onServerError = useServerErrors(setError)
  const tree = useMemo(() => buildTree(rows), [rows])
  const excluded = useMemo(() => {
    if (!isEdit) return new Set()
    const find = (list) => list.reduce((hit, n) => hit || (n.id === row.id ? n : find(n.children || [])), null)
    const node = find(tree)
    return new Set([row.id, ...(node ? descendantsOf(node) : [])])
  }, [isEdit, row, tree])
  const parentOptions = useMemo(() => {
    const out = []
    const walk = (list, depth) =>
      list.forEach((n) => {
        if (!excluded.has(n.id) && !n.deleted_at) out.push({ value: n.id, label: `${'— '.repeat(depth)}${n.name}` })
        walk(n.children || [], depth + 1)
      })
    walk(tree, 0)
    return out
  }, [tree, excluded])

  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = {
        name: v.name,
        description: v.description,
        slug: v.slug || null,
        parent_id: v.parent_id || null,
        region: v.region || null,
        body_side: v.body_side,
        color: v.color || null,
        model_identifier: v.model_identifier || null,
        recovery_hours: v.recovery_hours === '' || v.recovery_hours === null ? null : Number(v.recovery_hours),
        is_active: v.is_active,
        image: v.image,
      }
      if (v.image === null && row?.anatomy_image_url) payload.remove_image = true
      return saveWithImage(muscleGroupsApi, row?.id, payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? t('exercises.lookups.saved') : t('exercises.lookups.createdMsg'))
      onSaved()
    },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{isEdit ? row.name : t('exercises.lookups.muscles.new')}</DialogTitle>
        {detail.isFetching && <LinearProgress sx={{ mx: 3, height: 2 }} />}
        <DialogContent>
          <Grid container spacing={3} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2.25}>
                <FormTranslatableField name="name" control={control} label={t('exercises.lookups.fields.name')} />
                <FormTranslatableField name="description" control={control} label={t('exercises.lookups.fields.description')} multiline rows={3} requiredLocales={[]} />
                <FormSelect name="parent_id" control={control} label={t('exercises.lookups.fields.parent')} allowEmpty emptyLabel={t('exercises.lookups.muscles.root')} options={parentOptions} />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormSelect name="region" control={control} label={t('exercises.lookups.fields.region')} allowEmpty options={REGIONS.map((r) => ({ value: r, label: t(`exercises.lookups.regionsEnum.${r}`) }))} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormSelect name="body_side" control={control} label={t('exercises.lookups.fields.bodySide')} options={BODY_SIDES.map((s) => ({ value: s, label: t(`exercises.lookups.sidesEnum.${s}`) }))} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormColorPicker name="color" control={control} label={t('exercises.lookups.fields.color')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormNumberField name="recovery_hours" control={control} label={t('exercises.lookups.fields.recoveryHours')} unit="h" min={0} max={336} />
                  </Grid>
                </Grid>
                <FormTextField name="model_identifier" control={control} label={t('exercises.lookups.fields.modelIdentifier')} helperText={t('exercises.lookups.fields.modelIdentifierHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
                <FormTextField name="slug" control={control} label={t('exercises.lookups.fields.slug')} helperText={t('exercises.admin.fields.slugHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Stack spacing={2.25}>
                <FormImageUpload name="image" control={control} label={t('exercises.lookups.fields.anatomyImage')} aspect="1 / 1" />
                <FormSwitch name="is_active" control={control} label={t('exercises.lookups.fields.active')} />
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending || (isEdit && detail.isLoading)}>
            {mutation.isPending ? t('common.saving') : t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function RowMenu({ node, onEdit, onAddChild, onDelete, onRestore }) {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState(null)
  if (node.can_edit === false && !onAddChild) return null
  const close = (fn) => () => (setAnchor(null), fn())
  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('common.actions')}>
        <MoreVertRoundedIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {!node.deleted_at && (
          <MenuItem onClick={close(onAddChild)}>
            <ListItemIcon>
              <SubdirectoryArrowRightRoundedIcon fontSize="small" sx={flipInRtl} />
            </ListItemIcon>
            <ListItemText>{t('exercises.lookups.muscles.new')}</ListItemText>
          </MenuItem>
        )}
        {node.can_edit !== false && !node.deleted_at && (
          <MenuItem onClick={close(onEdit)}>
            <ListItemIcon>
              <EditRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('common.edit')}</ListItemText>
          </MenuItem>
        )}
        {node.can_edit !== false && node.deleted_at && (
          <MenuItem onClick={close(onRestore)}>
            <ListItemIcon>
              <RestoreRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('common.restore')}</ListItemText>
          </MenuItem>
        )}
        {node.can_edit !== false && !node.deleted_at && (
          <MenuItem onClick={close(onDelete)} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'inherit' }}>
              <DeleteOutlineRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('common.delete')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

function MuscleRow({ node, depth, handle, expanded, toggle, actions }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const c = node.color || theme.palette.text.secondary
  const kids = node.children?.length || 0
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1,
        py: 1,
        paddingInlineStart: 1 + depth * 4,
        borderBottom: `1px solid ${theme.fc.border}`,
        bgcolor: depth ? alpha(theme.palette.text.primary, 0.015) : theme.palette.background.paper,
        opacity: node.deleted_at ? 0.55 : 1,
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      {handle || <Box sx={{ width: 34 }} />}
      <IconButton size="small" onClick={toggle} disabled={!kids} sx={{ visibility: kids ? 'visible' : 'hidden', transform: expanded ? 'none' : 'rotate(-90deg)', transition: 'transform .2s', '[dir="rtl"] &': { transform: expanded ? 'none' : 'rotate(90deg)' } }} aria-label={t('common.more')} aria-expanded={expanded}>
        <ExpandMoreRoundedIcon fontSize="small" />
      </IconButton>
      <Box sx={{ width: 34, height: 34, borderRadius: 2.5, flexShrink: 0, bgcolor: alpha(c, 0.16), border: `1px solid ${alpha(c, 0.35)}`, display: 'grid', placeItems: 'center' }}>
        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: c, boxShadow: `0 0 10px ${alpha(c, 0.6)}` }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: depth ? 600 : 700 }} noWrap>
          {node.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="div">
          {node.slug}
          {kids ? ` · ${t('exercises.lookups.muscles.children', { count: kids })}` : ''}
        </Typography>
      </Box>
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ display: { xs: 'none', md: 'flex' } }}>
        {node.region && <Chip size="small" variant="outlined" label={t(`exercises.lookups.regionsEnum.${node.region}`)} />}
        {node.body_side && <Chip size="small" variant="outlined" label={t(`exercises.lookups.sidesEnum.${node.body_side}`)} />}
        {node.recovery_hours !== null && node.recovery_hours !== undefined && <Chip size="small" icon={<ScheduleRoundedIcon />} label={t('exercises.lookups.muscles.hours', { count: node.recovery_hours })} />}
        {node.body_regions?.length > 0 && <Chip size="small" label={`${t('exercises.lookups.muscles.regions')} · ${node.body_regions.length}`} />}
        <Swatch color={node.color} size={14} />
      </Stack>
      {(!node.is_active || node.deleted_at) && <StatusChip status={activeStatus(node)} map={ACTIVE_MAP} />}
      <ScopeBadge row={node} compact />
      <RowMenu node={node} {...actions(node)} />
    </Box>
  )
}

function Branch({ nodes, depth, expanded, setExpanded, onReorder, actions, reorderDisabled }) {
  return (
    <SortableList
      items={nodes}
      gap={0}
      disabled={(n) => reorderDisabled || n.can_edit === false || Boolean(n.deleted_at)}
      onReorder={onReorder}
      renderItem={(node, handle) => {
        const open = expanded.has(node.id)
        return (
          <Box>
            <MuscleRow node={node} depth={depth} handle={handle} expanded={open} toggle={() => setExpanded(node.id)} actions={actions} />
            {node.children?.length > 0 && (
              <Collapse in={open} unmountOnExit>
                <Branch nodes={node.children} depth={depth + 1} expanded={expanded} setExpanded={setExpanded} onReorder={onReorder} actions={actions} reorderDisabled={reorderDisabled} />
              </Collapse>
            )}
          </Box>
        )
      }}
    />
  )
}

/** Admin → muscle groups: hierarchical tree with drag reorder (per sibling group) and a rich edit dialog. */
export default function MuscleGroupsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const refresh = useLookupRefresh(QUERY_KEY)
  const [trashed, setTrashed] = useState(false)
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState(null) // { row?, parentId? }
  const [expandedIds, setExpandedIds] = useState(() => new Set())
  const key = [...QUERY_KEY, 'tree', trashed]
  const query = useQuery({ queryKey: key, queryFn: () => muscleGroupsApi.list({ per_page: 100, sort: 'sort_order', trashed: trashed ? 1 : undefined }) })
  const rows = useMemo(() => query.data?.data || [], [query.data])
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => `${r.name} ${r.slug}`.toLowerCase().includes(q))
  }, [rows, search])
  const tree = useMemo(() => buildTree(filteredRows), [filteredRows])
  useEffect(() => {
    if (search) setExpandedIds(new Set(rows.map((r) => r.id)))
  }, [search, rows])

  const reorder = useMutation({
    mutationFn: (siblings) => muscleGroupsApi.reorder(siblings.filter((s) => s.can_edit !== false).map((s) => s.id)),
    onMutate: (siblings) => {
      const order = Object.fromEntries(siblings.map((s, i) => [s.id, i]))
      qc.setQueryData(key, (old) => old && { ...old, data: old.data.map((r) => (r.id in order ? { ...r, sort_order: order[r.id] } : r)) })
    },
    onSuccess: () => (toast.success(t('exercises.lookups.reordered')), refresh()),
    onError: (e) => (toast.error(e), refresh()),
  })

  const actions = (node) => ({
    onEdit: () => setDialog({ row: node }),
    onAddChild: () => setDialog({ parentId: node.id }),
    onDelete: async () => {
      if (!(await confirm({ title: t('common.delete'), description: node.name, destructive: true }))) return
      try {
        await muscleGroupsApi.remove(node.id)
        toast.success(t('exercises.lookups.deleted'))
        refresh()
      } catch (e) {
        toast.error(e)
      }
    },
    onRestore: async () => {
      try {
        await muscleGroupsApi.restore(node.id)
        toast.success(t('exercises.lookups.restored'))
        refresh()
      } catch (e) {
        toast.error(e)
      }
    },
  })

  return (
    <>
      <PageHeader
        title={t('exercises.lookups.muscles.title')}
        subtitle={t('exercises.lookups.muscles.subtitle')}
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>
            {t('exercises.lookups.muscles.new')}
          </Button>
        }
      />
      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <SearchInput value={search} onChange={setSearch} />
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title={t('exercises.lookups.expandAll')}>
              <IconButton size="small" onClick={() => setExpandedIds(new Set(rows.map((r) => r.id)))} aria-label={t('exercises.lookups.expandAll')}>
                <UnfoldMoreRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={t('exercises.lookups.collapseAll')}>
              <IconButton size="small" onClick={() => setExpandedIds(new Set())} aria-label={t('exercises.lookups.collapseAll')}>
                <UnfoldLessRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <TrashedToggle checked={trashed} onChange={setTrashed} />
          </Stack>
        </Stack>
        {query.isLoading ? (
          <Stack>
            {Array.from({ length: 8 }).map((_, i) => (
              <Stack key={i} direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
                <Skeleton variant="rounded" width={34} height={34} />
                <Skeleton width="30%" />
              </Stack>
            ))}
          </Stack>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={query.refetch} />
        ) : !tree.length ? (
          <EmptyState icon={<AccessibilityNewRoundedIcon />} title={t('exercises.lookups.muscles.empty')} description={t('exercises.lookups.muscles.emptyText')} action={{ label: t('exercises.lookups.muscles.new'), onClick: () => setDialog({}) }} />
        ) : (
          <Branch
            nodes={tree}
            depth={0}
            expanded={expandedIds}
            setExpanded={(id) =>
              setExpandedIds((s) => {
                const n = new Set(s)
                n.has(id) ? n.delete(id) : n.add(id)
                return n
              })
            }
            onReorder={(siblings) => reorder.mutate(siblings)}
            actions={actions}
            reorderDisabled={Boolean(search)}
          />
        )}
      </Card>
      <MuscleDialog
        open={Boolean(dialog)}
        row={dialog?.row || null}
        parentId={dialog?.parentId}
        rows={rows}
        onClose={() => setDialog(null)}
        onSaved={() => {
          setDialog(null)
          refresh()
        }}
      />
    </>
  )
}
