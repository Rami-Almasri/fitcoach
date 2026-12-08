import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, LinearProgress, Skeleton, Stack, Tab, Tabs, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SectionCard, StatusChip } from '../../../components'
import { FormMultiSelect, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import { bodyRegionsApi } from '../lib/api'
import { BodyMap, KNOWN_SVG_IDS } from '../bodymap'
import SortableList from '../components/SortableList'
import { MuscleDot } from '../components/meta'
import { ACTIVE_MAP, activeStatus } from './LookupAdminPage'
import { useLookupRefresh } from './lookups'
import { ScopeBadge, muscleOptions, tr, useFacets } from './shared'

const VIEWS = ['front', 'back']
const SIDES = ['left', 'right', 'center']
const QUERY_KEY = ['admin', 'lookups', 'regions']
const KNOWN = new Set([...KNOWN_SVG_IDS.front, ...KNOWN_SVG_IDS.back])

function RegionDialog({ open, row, defaultView, muscleOpts, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const isEdit = Boolean(row?.id)
  const detail = useQuery({ queryKey: ['admin', 'lookup', 'region', row?.id], queryFn: () => bodyRegionsApi.get(row.id), enabled: open && isEdit })
  const defaults = useMemo(() => {
    const d = detail.data || row || {}
    return {
      name: tr(d, 'name'),
      view: d.view || defaultView,
      side: d.side || 'center',
      svg_id: d.svg_id || '',
      model_identifier: d.model_identifier || '',
      muscle_ids: (d.muscles || []).map((m) => m.id),
      is_active: d.is_active ?? true,
    }
  }, [detail.data, row, defaultView])
  const { control, handleSubmit, setError, reset } = useForm({ defaultValues: defaults })
  useEffect(() => {
    if (open) reset(defaults)
  }, [open, defaults, reset])
  const view = useWatch({ control, name: 'view' })
  const svgId = useWatch({ control, name: 'svg_id' })
  const svgOptions = useMemo(() => {
    const ids = KNOWN_SVG_IDS[view] || []
    const list = ids.map((id) => ({ value: id, label: id }))
    if (svgId && !ids.includes(svgId)) list.unshift({ value: svgId, label: `${svgId} · ${t('exercises.lookups.regions.noShape')}` })
    return list
  }, [view, svgId, t])
  const onServerError = useServerErrors(setError)
  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { name: v.name, view: v.view, side: v.side, svg_id: v.svg_id, model_identifier: v.model_identifier || null, muscle_ids: v.muscle_ids, is_active: v.is_active }
      return isEdit ? bodyRegionsApi.update(row.id, payload) : bodyRegionsApi.create(payload)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? t('exercises.lookups.saved') : t('exercises.lookups.createdMsg'))
      onSaved(saved)
    },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{isEdit ? row.name : t('exercises.lookups.regions.new')}</DialogTitle>
        {detail.isFetching && <LinearProgress sx={{ mx: 3, height: 2 }} />}
        <DialogContent>
          <Stack spacing={2.25} sx={{ pt: 1 }}>
            <FormTranslatableField name="name" control={control} label={t('exercises.lookups.fields.name')} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <FormSelect name="view" control={control} label={t('exercises.lookups.fields.view')} options={VIEWS.map((v) => ({ value: v, label: t(`exercises.bodyMap.${v}`) }))} />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <FormSelect name="side" control={control} label={t('exercises.lookups.fields.side')} options={SIDES.map((s) => ({ value: s, label: t(`exercises.lookups.sidesEnum.${s}`) }))} />
              </Grid>
            </Grid>
            <FormSelect name="svg_id" control={control} required label={t('exercises.lookups.fields.svgId')} helperText={t('exercises.lookups.regions.shapeHint')} options={svgOptions} slotProps={{ select: { MenuProps: { PaperProps: { sx: { maxHeight: 320 } } } } }} />
            <FormTextField name="model_identifier" control={control} label={t('exercises.lookups.fields.modelIdentifier')} helperText={t('exercises.lookups.fields.modelIdentifierHelp')} placeholder="pectoralis_major.L" slotProps={{ htmlInput: { dir: 'ltr' } }} />
            <FormMultiSelect name="muscle_ids" control={control} label={t('exercises.lookups.fields.muscles')} options={muscleOpts} />
            <FormSwitch name="is_active" control={control} label={t('exercises.lookups.fields.active')} />
          </Stack>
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

/** Admin → body regions: per-view list with drag reorder and a live body-map preview. */
export default function BodyRegionsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const refresh = useLookupRefresh(QUERY_KEY)
  const [view, setView] = useState('front')
  const [selectedId, setSelectedId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const facets = useFacets().data
  const muscleOpts = useMemo(() => muscleOptions(facets?.muscles), [facets])
  const key = [...QUERY_KEY, 'all']
  const query = useQuery({ queryKey: key, queryFn: () => bodyRegionsApi.list({ per_page: 100, sort: 'sort_order' }) })
  const all = useMemo(() => query.data?.data || [], [query.data])
  const rows = useMemo(() => all.filter((r) => r.view === view).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id), [all, view])
  const selected = all.find((r) => r.id === selectedId) || null

  // Shape the admin rows like the body-map API payload for the live preview.
  const previewRegions = useMemo(
    () => all.filter((r) => r.is_active).map((r) => ({ ...r, muscle_ids: (r.muscles || []).map((m) => m.id) })),
    [all],
  )

  const reorder = useMutation({
    mutationFn: (next) => bodyRegionsApi.reorder(next.filter((r) => r.can_edit !== false).map((r) => r.id)),
    onMutate: (next) => {
      const order = Object.fromEntries(next.map((r, i) => [r.id, i]))
      qc.setQueryData(key, (old) => old && { ...old, data: old.data.map((r) => (r.id in order ? { ...r, sort_order: order[r.id] } : r)) })
    },
    onSuccess: () => (toast.success(t('exercises.lookups.reordered')), refresh()),
    onError: (e) => (toast.error(e), refresh()),
  })
  const remove = async (r) => {
    if (!(await confirm({ title: t('common.delete'), description: r.name, destructive: true }))) return
    try {
      await bodyRegionsApi.remove(r.id)
      toast.success(t('exercises.lookups.deleted'))
      if (selectedId === r.id) setSelectedId(null)
      refresh()
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <>
      <PageHeader
        title={t('exercises.lookups.regions.title')}
        subtitle={t('exercises.lookups.regions.subtitle')}
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>
            {t('exercises.lookups.regions.new')}
          </Button>
        }
      />
      <Grid container spacing={3} alignItems="flex-start">
        <Grid size={{ xs: 12, md: 7 }}>
          <Card>
            <Tabs value={view} onChange={(_, v) => (setView(v), setSelectedId(null))} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
              {VIEWS.map((v) => (
                <Tab key={v} value={v} label={`${t(`exercises.bodyMap.${v}`)} · ${all.filter((r) => r.view === v).length}`} />
              ))}
            </Tabs>
            {query.isLoading ? (
              <Stack spacing={1} sx={{ p: 2 }}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} variant="rounded" height={56} />
                ))}
              </Stack>
            ) : query.isError ? (
              <ErrorState error={query.error} onRetry={query.refetch} />
            ) : !rows.length ? (
              <EmptyState icon={<SelfImprovementRoundedIcon />} title={t('exercises.lookups.regions.empty')} description={t('exercises.lookups.regions.emptyText')} action={{ label: t('exercises.lookups.regions.new'), onClick: () => setDialog({}) }} />
            ) : (
              <Box sx={{ p: 1.5 }}>
                <SortableList
                  items={rows}
                  gap={0.75}
                  disabled={(r) => r.can_edit === false}
                  onReorder={(next) => reorder.mutate(next)}
                  renderItem={(r, handle) => {
                    const active = r.id === selectedId
                    const color = r.muscles?.[0]?.color || theme.fc.brand.primary
                    return (
                      <Card
                        onClick={() => setSelectedId(active ? null : r.id)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          p: 0.75,
                          paddingInlineEnd: 1,
                          cursor: 'pointer',
                          ...(active && { borderColor: alpha(color, 0.6), bgcolor: alpha(color, 0.07), boxShadow: `0 0 0 1px ${alpha(color, 0.3)}` }),
                        }}
                      >
                        {handle || <Box sx={{ width: 34 }} />}
                        <MuscleDot color={color} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>
                              {r.name}
                            </Typography>
                            {!KNOWN.has(r.svg_id) && (
                              <Tooltip title={t('exercises.lookups.regions.noShape')}>
                                <WarningAmberRoundedIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                              </Tooltip>
                            )}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }} dir="ltr" component="div" noWrap>
                            {r.svg_id}
                            {r.model_identifier ? ` · ${r.model_identifier}` : ''}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 220, overflow: 'hidden' }}>
                          {(r.muscles || []).slice(0, 2).map((m) => (
                            <Chip key={m.id} size="small" label={m.name} variant="outlined" />
                          ))}
                          {(r.muscles?.length || 0) > 2 && <Chip size="small" label={t('exercises.more', { count: r.muscles.length - 2 })} />}
                        </Stack>
                        {!r.is_active && <StatusChip status={activeStatus(r)} map={ACTIVE_MAP} />}
                        <ScopeBadge row={r} compact />
                        {r.can_edit !== false && (
                          <>
                            <IconButton size="small" onClick={(e) => (e.stopPropagation(), setDialog(r))} aria-label={t('common.edit')}>
                              <EditRoundedIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={(e) => (e.stopPropagation(), remove(r))} aria-label={t('common.delete')}>
                              <DeleteOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </>
                        )}
                      </Card>
                    )
                  }}
                />
              </Box>
            )}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
          <SectionCard variant="hero" title={t('exercises.lookups.regions.preview')} subtitle={selected ? selected.name : t('exercises.lookups.regions.selectHint')}>
            <Box sx={{ maxWidth: 300, mx: 'auto' }}>
              <BodyMap
                regions={previewRegions}
                view={view}
                onViewChange={(v) => (setView(v), setSelectedId(null))}
                selected={selectedId ? [selectedId] : []}
                onSelect={(ids) => setSelectedId(ids[0] ?? null)}
              />
            </Box>
            {selected?.muscles?.length > 0 && (
              <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" justifyContent="center" sx={{ mt: 2 }}>
                {selected.muscles.map((m) => (
                  <Chip key={m.id} icon={<MuscleDot color={m.color} />} label={m.name} sx={{ '& .MuiChip-icon': { marginInlineStart: 1 } }} />
                ))}
              </Stack>
            )}
          </SectionCard>
        </Grid>
      </Grid>
      <RegionDialog
        open={Boolean(dialog)}
        row={dialog?.id ? dialog : null}
        defaultView={view}
        muscleOpts={muscleOpts}
        onClose={() => setDialog(null)}
        onSaved={(saved) => {
          setDialog(null)
          if (saved?.id) setSelectedId(saved.id)
          refresh()
        }}
      />
    </>
  )
}
