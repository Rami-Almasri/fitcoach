import { useMemo, useState } from 'react'
import { Box, Button, FormControlLabel, Stack, Switch, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import UnarchiveRoundedIcon from '@mui/icons-material/UnarchiveRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import { useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { adminExercisesApi } from '../lib/api'
import ExerciseThumb from '../components/ExerciseThumb'
import { DifficultyMeter, MuscleDot, TrackingIcon } from '../components/meta'
import { ScopeBadge, muscleOptions, useFacets } from './shared'

export const EXERCISE_STATUS = { draft: { color: 'warning', labelKey: 'exercises.status.draft' }, published: { color: 'success', labelKey: 'exercises.status.published' }, archived: { color: 'default', labelKey: 'exercises.status.archived' } }

/** Hook with the shared exercise row actions (list + detail). */
export function useExerciseActions() {
  const { t } = useTranslation()
  const toast = useToast()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'exercises'] })
  return {
    duplicate: async (row) => {
      const copy = await adminExercisesApi.duplicate(row.id)
      toast.success(t('exercises.detail.duplicated'))
      refresh()
      navigate(`/admin/exercises/${copy.id}/edit`)
    },
    archive: async (row) => (await adminExercisesApi.archive(row.id), toast.success(t('exercises.admin.archived')), refresh()),
    unarchive: async (row) => (await adminExercisesApi.unarchive(row.id), toast.success(t('exercises.admin.unarchived')), refresh()),
    remove: async (row) => (await adminExercisesApi.remove(row.id), toast.success(t('exercises.admin.deleted')), refresh()),
    restore: async (row) => (await adminExercisesApi.restore(row.id), toast.success(t('exercises.admin.restored')), refresh()),
    refresh,
  }
}

export default function AdminExercisesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const { formatNumber } = useFormat()
  const canCreate = useCan('exercises.create')
  const canUpdate = useCan('exercises.update')
  const canDelete = useCan('exercises.delete')
  const actions = useExerciseActions()
  const facets = useFacets().data
  const [trashed, setTrashed] = useState(false)

  const filters = useMemo(
    () => [
      { key: 'muscle_id', type: 'select', label: t('exercises.facets.muscle'), options: muscleOptions(facets?.muscles) },
      { key: 'equipment_id', type: 'select', label: t('exercises.facets.equipment'), options: (facets?.equipment || []).map((e) => ({ value: e.id, label: e.name })) },
      { key: 'category_id', type: 'select', label: t('exercises.facets.category'), options: (facets?.categories || []).map((c) => ({ value: c.id, label: c.name })) },
      { key: 'difficulty', type: 'multiselect', label: t('exercises.facets.difficulty'), options: (facets?.difficulties || []).map((d) => ({ value: d, label: t(`exercises.difficulty.${d}`) })) },
      { key: 'tracking_type', type: 'multiselect', label: t('exercises.facets.tracking'), options: (facets?.tracking_types || []).map((x) => ({ value: x.value, label: t(`exercises.tracking.${x.value}`) })) },
      { key: 'status', type: 'multiselect', label: t('exercises.facets.status'), options: (facets?.statuses || ['draft', 'published', 'archived']).map((s) => ({ value: s, label: t(`exercises.status.${s}`) })) },
      { key: 'is_global', type: 'select', label: t('exercises.facets.scope'), options: [{ value: '1', label: t('exercises.global') }, { value: '0', label: t('exercises.gym') }] },
    ],
    [facets, t],
  )

  const columns = [
    {
      field: 'name',
      headerName: t('exercises.admin.exercise'),
      sortable: true,
      primary: true,
      render: (r) => (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 220 }}>
          <ExerciseThumb exercise={r} aspect="1 / 1" iconSize={16} radius={10} sx={{ width: 44, flexShrink: 0, opacity: r.deleted_at ? 0.5 : 1 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 650, textDecoration: r.deleted_at ? 'line-through' : 'none' }} noWrap>
              {r.name}
            </Typography>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <ScopeBadge row={r} compact />
              <Typography variant="caption" color="text.secondary" noWrap>
                {r.slug}
              </Typography>
            </Stack>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'primary_muscles',
      headerName: t('exercises.admin.muscles'),
      hideOnMobile: true,
      render: (r) => (
        <Stack spacing={0.25}>
          {(r.primary_muscles || []).slice(0, 2).map((m) => (
            <Stack key={m.id} direction="row" spacing={0.75} alignItems="center">
              <MuscleDot color={m.color} size={6} />
              <Typography variant="caption" noWrap>
                {m.name}
              </Typography>
            </Stack>
          ))}
        </Stack>
      ),
    },
    { field: 'difficulty', headerName: t('exercises.facets.difficulty'), sortable: true, render: (r) => <DifficultyMeter value={r.difficulty} /> },
    {
      field: 'tracking_type',
      headerName: t('exercises.facets.tracking'),
      hideOnMobile: true,
      render: (r) => (
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary' }}>
          <TrackingIcon type={r.tracking_type} sx={{ fontSize: 16 }} />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {t(`exercises.tracking.${r.tracking_type}`)}
          </Typography>
        </Stack>
      ),
    },
    { field: 'status', headerName: t('common.status'), render: (r) => (r.deleted_at ? <StatusChip status="deleted" map={{ deleted: { color: 'error', labelKey: 'exercises.admin.deletedBadge' } }} /> : <StatusChip status={r.status} map={EXERCISE_STATUS} />) },
    { field: 'is_global', key: 'scope', headerName: t('exercises.admin.scope'), hideOnMobile: true, render: (r) => <ScopeBadge row={r} /> },
    { field: 'usage_count', headerName: t('exercises.admin.usage'), sortable: true, align: 'right', hideOnMobile: true, render: (r) => <span className="fc-num">{formatNumber(r.usage_count || 0)}</span> },
  ]

  return (
    <>
      <PageHeader
        title={t('exercises.admin.title')}
        subtitle={t('exercises.admin.subtitle')}
        actions={
          canCreate && (
            <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">
              {t('exercises.admin.new')}
            </Button>
          )
        }
      />
      <DataTable
        queryKey={['admin', 'exercises']}
        fetcher={adminExercisesApi.list}
        columns={columns}
        filters={filters}
        defaultSort="name"
        extraParams={trashed ? { trashed: 1 } : undefined}
        searchPlaceholder={t('exercises.searchPlaceholder')}
        onRowClick={(r) => navigate(String(r.id))}
        toolbarActions={
          canDelete && (
            <FormControlLabel control={<Switch size="small" checked={trashed} onChange={(e) => setTrashed(e.target.checked)} />} label={<Typography variant="body2">{t('exercises.admin.showDeleted')}</Typography>} sx={{ m: 0, gap: 0.5 }} />
          )
        }
        bulkActions={
          canUpdate
            ? [
                {
                  key: 'archive',
                  label: t('exercises.admin.bulkArchive'),
                  icon: <ArchiveRoundedIcon fontSize="small" />,
                  confirm: true,
                  onAction: async (ids) => {
                    const results = await Promise.allSettled(ids.map((id) => adminExercisesApi.archive(id)))
                    const ok = results.filter((r) => r.status === 'fulfilled').length
                    if (ok) toast.success(t('exercises.admin.bulkArchived', { count: ok }))
                    const failed = results.find((r) => r.status === 'rejected')
                    if (failed) toast.error(failed.reason)
                    actions.refresh()
                  },
                },
              ]
            : []
        }
        rowActions={(r) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(r.id)) },
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${r.id}/edit`), hidden: !canUpdate || !r.can_edit || Boolean(r.deleted_at) },
          { key: 'duplicate', label: r.can_edit ? t('exercises.detail.duplicate') : t('exercises.admin.duplicateToCustomize'), icon: <ContentCopyRoundedIcon fontSize="small" />, onClick: actions.duplicate, hidden: !canCreate || Boolean(r.deleted_at) },
          { key: 'archive', label: t('exercises.admin.archive'), icon: <ArchiveRoundedIcon fontSize="small" />, onClick: actions.archive, hidden: !canUpdate || !r.can_edit || r.status === 'archived' || Boolean(r.deleted_at) },
          { key: 'unarchive', label: t('exercises.admin.unarchive'), icon: <UnarchiveRoundedIcon fontSize="small" />, onClick: actions.unarchive, hidden: !canUpdate || !r.can_edit || r.status !== 'archived' || Boolean(r.deleted_at) },
          { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, onClick: actions.restore, hidden: !canDelete || !r.can_edit || !r.deleted_at },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, confirm: { destructive: true, title: t('common.delete'), description: r.name }, onClick: actions.remove, hidden: !canDelete || !r.can_edit || Boolean(r.deleted_at) },
        ]}
        emptyState={{
          icon: <FitnessCenterRoundedIcon />,
          title: t('exercises.admin.empty'),
          description: t('exercises.admin.emptyText'),
          action: canCreate ? { label: t('exercises.admin.new'), onClick: () => navigate('new') } : undefined,
        }}
      />
    </>
  )
}
