import { useEffect, useMemo, useState } from 'react'
import { Box, Button, Chip, Grid2 as Grid, IconButton, Stack, Switch, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { FormProvider, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import WebRoundedIcon from '@mui/icons-material/WebRounded'
import { EmptyState, ErrorState, PageHeader, SectionCard, StatusChip } from '../../components'
import { DetailSkeleton } from '../../components/feedback/LoadingState'
import { FormDatePicker, FormNumberField, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors, useUnsavedChangesGuard } from '../../components/form'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { useAuth } from '../../app/AuthProvider'
import { STATUS_MAP, cleanTr, pagesApi, sectionTypesApi, slugify, tr } from './api'
import { publicPathFor, publicUrlFor } from './PagesListPage'
import AddSectionDialog from './components/AddSectionDialog'
import { FieldGrid } from './components/SectionFields'
import SeoFields, { seoToForm, seoToPayload } from './components/SeoFields'
import { SECTION_ICONS } from './components/sectionIcons'
import { defaultData, sectionSummary, toFormData, toPayloadData } from './components/sectionSchema'

let keySeq = 0
const newKey = () => `s${Date.now()}${keySeq++}`

function toForm(page, schemas) {
  return {
    title: tr(page?.translations?.title || (page?.title ? { en: page.title } : null)),
    slug: page?.slug || '',
    type: page?.type || 'page',
    status: page?.status || 'draft',
    published_at: page?.published_at || null,
    show_in_nav: page?.show_in_nav ?? false,
    nav_location: page?.nav_location || 'header',
    nav_order: page?.nav_order ?? 0,
    seo: seoToForm(page?.seo),
    sections: (page?.sections || []).map((s) => ({ key: newKey(), id: s.id, type: s.type, is_visible: s.is_visible !== false, data: toFormData(schemas[s.type]?.fields || [], s.data) })),
  }
}

function toPayload(v, schemas) {
  return {
    title: cleanTr(v.title),
    slug: v.slug,
    type: v.type,
    status: v.status,
    published_at: v.published_at || null,
    show_in_nav: Boolean(v.show_in_nav),
    nav_location: v.nav_location,
    nav_order: Number(v.nav_order) || 0,
    seo: seoToPayload(v.seo),
    sections: v.sections.map((s) => ({ ...(s.id ? { id: s.id } : {}), type: s.type, is_visible: Boolean(s.is_visible), data: toPayloadData(schemas[s.type]?.fields || [], s.data) })),
  }
}

function SortableSection({ item, index, count, schema, open, onToggle, onMove, onDuplicate, onRemove, resolved }) {
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.key })
  const values = useWatch({ name: `sections.${index}` }) || item
  const Icon = SECTION_ICONS[item.type] || WebRoundedIcon
  const summary = sectionSummary(values.data, i18n.language)
  const known = Boolean(schema)
  return (
    <Box
      ref={setNodeRef}
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        position: 'relative',
        zIndex: isDragging ? 2 : 'auto',
        borderRadius: 3,
        border: `1px solid ${open ? alpha(theme.palette.primary.main, 0.5) : theme.fc.border}`,
        bgcolor: 'background.paper',
        boxShadow: isDragging ? 8 : 'none',
        opacity: values.is_visible ? 1 : 0.65,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ p: 1, paddingInlineEnd: 1.5 }}>
        <Tooltip title={t('cms.sections.drag')}>
          <IconButton ref={setActivatorNodeRef} {...attributes} {...listeners} size="small" aria-label={t('cms.sections.drag')} sx={{ cursor: 'grab', touchAction: 'none' }}>
            <DragIndicatorRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Box onClick={onToggle} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 0, cursor: 'pointer', py: 0.5 }} role="button" tabIndex={0} aria-expanded={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle())}>
          <Box sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.primary, 0.14), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
            <Icon fontSize="small" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {t(`cms.sections.types.${item.type}`, { defaultValue: item.type })}
            </Typography>
            {summary && (
              <Typography variant="caption" color="text.secondary" noWrap component="p">
                {summary}
              </Typography>
            )}
          </Box>
        </Box>
        <Tooltip title={values.is_visible ? t('cms.sections.visible') : t('cms.sections.hidden')}>
          <Box>
            <FormSwitch name={`sections.${index}.is_visible`} label="" sx={{ mr: 0 }} />
          </Box>
        </Tooltip>
        <Stack direction="row" sx={{ display: { xs: 'none', sm: 'flex' } }}>
          <IconButton size="small" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label={t('cms.sections.moveUp')}>
            <ArrowUpwardRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label={t('cms.sections.moveDown')}>
            <ArrowDownwardRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => onDuplicate(index)} aria-label={t('cms.sections.duplicate')}>
            <ContentCopyRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
        <IconButton size="small" color="error" onClick={() => onRemove(index)} aria-label={t('cms.sections.remove')}>
          <DeleteOutlineRoundedIcon fontSize="small" />
        </IconButton>
        <IconButton size="small" onClick={onToggle} aria-label={t('common.details')} sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>
          <ExpandMoreRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
      {open && (
        <Box sx={{ p: { xs: 2, md: 2.5 }, pt: 1, borderTop: `1px solid ${theme.fc.border}` }}>
          {known ? (
            <>
              {schema.one_of?.length > 0 && (
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mb: 1.5 }}>
                  {schema.one_of.map((g) => t('cms.sections.oneOf', { fields: g.map((f) => t(`cms.sections.fields.${f}`, { defaultValue: f })).join(' / ') })).join(' · ')}
                </Typography>
              )}
              <Box sx={{ pt: 1.5 }}>
                <FieldGrid fields={schema.fields} prefix={`sections.${index}.data`} resolved={resolved} />
              </Box>
            </>
          ) : (
            <Typography color="text.secondary">{item.type}</Typography>
          )}
        </Box>
      )}
    </Box>
  )
}

/** `/admin/pages/new` and `/admin/pages/:id` — page meta + drag-and-drop section builder driven by the section schemas. */
export default function PageEditorPage() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const { t } = useTranslation()
  const typesQ = useQuery({ queryKey: ['admin', 'cms', 'section-types'], queryFn: sectionTypesApi.list, staleTime: Infinity })
  const pageQ = useQuery({ queryKey: ['admin', 'cms', 'pages', id], queryFn: () => pagesApi.get(id), enabled: !isNew })
  // Resolved (public) data gives media preview urls for existing media ids.
  const resolvedQ = useQuery({ queryKey: ['admin', 'cms', 'pages', id, 'resolved'], queryFn: () => pagesApi.preview(id), enabled: !isNew, staleTime: Infinity, retry: false })

  if (typesQ.isLoading || (!isNew && pageQ.isLoading)) return <DetailSkeleton />
  if (typesQ.isError || pageQ.isError) return <ErrorState error={typesQ.error || pageQ.error} onRetry={() => (typesQ.isError ? typesQ.refetch() : pageQ.refetch())} />
  const schemas = Object.fromEntries((typesQ.data || []).map((s) => [s.type, s]))
  return <PageEditor key={pageQ.data?.id || 'new'} page={isNew ? null : pageQ.data} schemas={schemas} types={typesQ.data || []} resolved={resolvedQ.data?.page} />
}

function PageEditor({ page, schemas, types, resolved }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const methods = useForm({ defaultValues: toForm(page, schemas) })
  const { control, handleSubmit, setError, reset, formState, setValue, getValues, getFieldState } = methods
  const { user } = useAuth()
  const gymSlug = user?.gym?.slug
  const { fields, append, remove, move, insert } = useFieldArray({ control, name: 'sections', keyName: '_rhf' })
  const [openKeys, setOpenKeys] = useState(() => new Set())
  const [adding, setAdding] = useState(false)
  const onServerError = useServerErrors(setError, { toastOnValidation: true })
  const resolvedById = useMemo(() => Object.fromEntries((resolved?.sections || []).map((s) => [s.id, s.data])), [resolved])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const save = useMutation({
    mutationFn: (v) => (page ? pagesApi.update(page.id, toPayload(v, schemas)) : pagesApi.create(toPayload(v, schemas))),
    onError: (e) => {
      onServerError(e)
      // Open sections that have errors.
      const keys = Object.keys(e?.errors || {})
        .map((k) => k.match(/^sections\.(\d+)\./)?.[1])
        .filter(Boolean)
        .map((i) => getValues(`sections.${i}.key`))
      if (keys.length) setOpenKeys((s) => new Set([...s, ...keys]))
    },
    onSuccess: (saved) => {
      toast.success(page ? t('cms.common.saved') : t('cms.common.created'))
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'pages'] })
      qc.invalidateQueries({ queryKey: ['site'] })
      if (!page) navigate(`/admin/pages/${saved.id}`, { replace: true })
      else reset(toForm(saved, schemas))
    },
  })
  useUnsavedChangesGuard(formState.isDirty && !save.isPending)

  const preview = useMutation({
    mutationFn: () => pagesApi.preview(page.id),
    onSuccess: (res) => {
      window.open(publicUrlFor(page, gymSlug, { preview_token: res.token }), '_blank', 'noopener')
    },
    onError: (e) => toast.error(e),
  })
  const duplicate = useMutation({
    mutationFn: () => pagesApi.duplicate(page.id),
    onSuccess: (copy) => {
      toast.success(t('cms.pages.duplicated'))
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'pages'] })
      navigate(`/admin/pages/${copy.id}`)
    },
    onError: (e) => toast.error(e),
  })

  const toggle = (key) => setOpenKeys((s) => {
    const n = new Set(s)
    n.has(key) ? n.delete(key) : n.add(key)
    return n
  })
  const addSection = (type) => {
    const key = newKey()
    append({ key, type, is_visible: true, data: defaultData(schemas[type]) })
    setOpenKeys((s) => new Set([...s, key]))
    setAdding(false)
  }
  const duplicateSection = (index) => {
    const src = getValues(`sections.${index}`)
    const key = newKey()
    insert(index + 1, { ...JSON.parse(JSON.stringify(src)), id: undefined, key })
    setOpenKeys((s) => new Set([...s, key]))
  }
  const removeSection = async (index) => {
    if (await confirm({ title: t('cms.sections.removeConfirm'), destructive: true })) remove(index)
  }
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const from = fields.findIndex((f) => f.key === active.id)
    const to = fields.findIndex((f) => f.key === over.id)
    if (from >= 0 && to >= 0) move(from, to)
  }

  const title = useWatch({ control, name: 'title' })
  const status = useWatch({ control, name: 'status' })
  const showInNav = useWatch({ control, name: 'show_in_nav' })
  // New pages: derive the slug from the English title until the slug field is touched.
  useEffect(() => {
    if (!page && !getFieldState('slug').isTouched) setValue('slug', slugify(title?.en || ''), { shouldDirty: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title?.en])

  return (
    <FormProvider {...methods}>
      <PageHeader
        title={page ? title?.en || page.title || t('cms.pages.edit') : t('cms.pages.new')}
        subtitle={page ? <Box component="span" dir="ltr">{publicPathFor(page)}</Box> : t('cms.pages.subtitle')}
        actions={
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {page && (
              <>
                <Tooltip title={t('cms.pages.previewHelp')}>
                  <Button variant="outlined" color="inherit" startIcon={<VisibilityRoundedIcon />} onClick={() => preview.mutate()} disabled={preview.isPending}>
                    {t('cms.pages.preview')}
                  </Button>
                </Tooltip>
                {page.is_live && (
                  <IconButton component="a" href={publicUrlFor(page, gymSlug)} target="_blank" rel="noopener" aria-label={t('cms.common.viewLive')}>
                    <OpenInNewRoundedIcon />
                  </IconButton>
                )}
                <Button color="inherit" startIcon={<ContentCopyRoundedIcon />} onClick={() => duplicate.mutate()} disabled={duplicate.isPending}>
                  {t('cms.pages.duplicate')}
                </Button>
              </>
            )}
            <Button variant="contained" type="submit" form="page-form" disabled={save.isPending}>
              {save.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </Stack>
        }
      >
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <StatusChip status={status} map={STATUS_MAP} />
          {page && <Chip size="small" variant="outlined" label={page.is_live ? t('cms.common.live') : t('cms.common.notLive')} color={page.is_live ? 'success' : 'default'} />}
        </Stack>
      </PageHeader>
      <Box component="form" id="page-form" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <SectionCard
              title={t('cms.pages.sections')}
              subtitle={t('cms.pages.sectionsCount', { count: fields.length })}
              action={
                <Button variant="contained" size="small" startIcon={<AddRoundedIcon />} onClick={() => setAdding(true)}>
                  {t('cms.sections.add')}
                </Button>
              }
            >
              {!fields.length ? (
                <EmptyState compact icon={<WebRoundedIcon />} title={t('cms.sections.empty')} description={t('cms.sections.emptyText')} action={{ label: t('cms.sections.add'), onClick: () => setAdding(true) }} />
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={fields.map((f) => f.key)} strategy={verticalListSortingStrategy}>
                    <Stack spacing={1.25}>
                      {fields.map((f, i) => (
                        <SortableSection
                          key={f.key}
                          item={f}
                          index={i}
                          count={fields.length}
                          schema={schemas[f.type]}
                          open={openKeys.has(f.key)}
                          onToggle={() => toggle(f.key)}
                          onMove={move}
                          onDuplicate={duplicateSection}
                          onRemove={removeSection}
                          resolved={f.id ? resolvedById[f.id] : null}
                        />
                      ))}
                    </Stack>
                  </SortableContext>
                </DndContext>
              )}
              {fields.length > 0 && (
                <Button fullWidth variant="outlined" startIcon={<AddRoundedIcon />} onClick={() => setAdding(true)} sx={{ mt: 2, borderStyle: 'dashed', minHeight: 48 }}>
                  {t('cms.sections.add')}
                </Button>
              )}
            </SectionCard>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
              <SectionCard title={t('cms.common.details')}>
                <Stack spacing={2}>
                  <FormTranslatableField name="title" control={control} label={t('cms.common.title')} inputProps={{ maxLength: 150 }} />
                  <FormTextField name="slug" control={control} label={t('cms.common.slug')} required helperText={t('cms.common.slugHelp')} inputProps={{ dir: 'ltr', maxLength: 120 }} rules={{ required: true, pattern: { value: /^[a-z0-9-]+$/, message: t('cms.common.slugHelp') } }} />
                  <FormSelect name="type" control={control} label={t('cms.common.type')} options={['page', 'home', 'legal', 'landing'].map((v) => ({ value: v, label: t(`cms.pages.types.${v}`) }))} />
                  <FormSelect name="status" control={control} label={t('cms.common.status')} options={['draft', 'published', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) }))} />
                  <FormDatePicker name="published_at" control={control} label={t('cms.common.publishedAt')} withTime />
                </Stack>
              </SectionCard>
              <SectionCard title={t('cms.pages.nav')}>
                <Stack spacing={2}>
                  <FormSwitch name="show_in_nav" control={control} label={t('cms.pages.showInNav')} />
                  {showInNav && (
                    <>
                      <FormSelect name="nav_location" control={control} label={t('cms.pages.navLocation')} options={['header', 'footer', 'both'].map((v) => ({ value: v, label: t(`cms.pages.locations.${v}`) }))} />
                      <FormNumberField name="nav_order" control={control} label={t('cms.pages.navOrder')} min={0} step={1} />
                    </>
                  )}
                </Stack>
              </SectionCard>
              <SectionCard title={t('cms.common.seo')}>
                <SeoFields />
              </SectionCard>
            </Stack>
          </Grid>
        </Grid>
      </Box>
      <AddSectionDialog open={adding} onClose={() => setAdding(false)} types={types} onPick={addSection} />
      <Box sx={{ height: theme.spacing(4) }} />
    </FormProvider>
  )
}
