import { useEffect, useState } from 'react'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import QuizRoundedIcon from '@mui/icons-material/QuizRounded'
import { EmptyState, ErrorState, PageHeader, SectionCard, StatusChip } from '../../components'
import { TableSkeleton } from '../../components/feedback/LoadingState'
import { FormSelect, FormTranslatableField, useServerErrors } from '../../components/form'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { STATUS_MAP, cleanTr, faqCategoriesApi, faqsApi, tr } from './api'
import CmsTabs from './components/CmsTabs'
import { TaxonomyManager } from './components/TaxonomyDialog'

const KEY = ['admin', 'cms', 'faqs', 'all']

function FaqRow({ faq, onEdit, onDelete }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: faq.id })
  return (
    <Stack
      ref={setNodeRef}
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ transform: CSS.Transform.toString(transform), transition, p: 1.25, borderRadius: 3, border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper', boxShadow: isDragging ? 8 : 'none', position: 'relative', zIndex: isDragging ? 2 : 'auto' }}
    >
      <IconButton ref={setActivatorNodeRef} {...attributes} {...listeners} size="small" aria-label={t('cms.common.dragToReorder')} sx={{ cursor: 'grab', touchAction: 'none' }}>
        <DragIndicatorRoundedIcon fontSize="small" />
      </IconButton>
      <Box sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={onEdit}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {faq.question}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="p">
          {faq.answer}
        </Typography>
      </Box>
      {faq.category && <Chip size="small" variant="outlined" label={faq.category.name} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />}
      <StatusChip status={faq.status} map={STATUS_MAP} />
      <Tooltip title={t('common.edit')}>
        <IconButton size="small" onClick={onEdit} aria-label={t('common.edit')}>
          <EditRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('common.delete')}>
        <IconButton size="small" color="error" onClick={onDelete} aria-label={t('common.delete')}>
          <DeleteOutlineRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  )
}

function FaqDialog({ faq, open, onClose, categories }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, setError, reset } = useForm()
  useEffect(() => {
    if (open) {
      reset({
        question: tr(faq?.translations?.question || (faq?.question ? { en: faq.question } : null)),
        answer: tr(faq?.translations?.answer || (faq?.answer ? { en: faq.answer } : null)),
        category_id: faq?.category_id || '',
        status: faq?.status || 'published',
      })
    }
  }, [open, faq, reset])
  const onServerError = useServerErrors(setError)
  const save = useMutation({
    mutationFn: (v) => {
      const payload = { question: cleanTr(v.question), answer: cleanTr(v.answer), category_id: v.category_id || null, status: v.status }
      return faq ? faqsApi.update(faq.id, payload) : faqsApi.create(payload)
    },
    onError: onServerError,
    onSuccess: () => {
      toast.success(faq ? t('cms.common.saved') : t('cms.common.created'))
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'faq'] })
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'faqs'] })
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'faq-categories'] })
      onClose()
    },
  })
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
        <DialogTitle>{faq ? t('cms.faq.edit') : t('cms.faq.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <FormTranslatableField name="question" control={control} label={t('cms.faq.question')} inputProps={{ maxLength: 300 }} />
            <FormTranslatableField name="answer" control={control} label={t('cms.faq.answer')} multiline rows={5} inputProps={{ maxLength: 5000 }} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormSelect name="category_id" control={control} label={t('cms.common.category')} allowEmpty emptyLabel={t('cms.faq.uncategorized')} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormSelect name="status" control={control} label={t('cms.common.status')} options={['published', 'draft'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) }))} />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

/** `/admin/faq` — FAQ manager with categories and drag-reorder. */
export default function FaqManagerPage() {
  const theme = useTheme()
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [category, setCategory] = useState('all')
  const [dialog, setDialog] = useState({ open: false, faq: null })
  const faqsQ = useQuery({ queryKey: KEY, queryFn: () => faqsApi.list({ per_page: 200, sort: 'order' }) })
  const catsQ = useQuery({ queryKey: ['admin', 'cms', 'faq-categories', 'manage'], queryFn: () => faqCategoriesApi.list({ per_page: 100 }) })
  const [items, setItems] = useState([])
  useEffect(() => setItems(faqsQ.data?.data || []), [faqsQ.data])
  const categories = catsQ.data?.data || []
  const visible = items.filter((f) => category === 'all' || (category === 'none' ? !f.category_id : f.category_id === category))
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const reorder = useMutation({
    mutationFn: (ids) => faqsApi.reorder(ids),
    onSuccess: () => toast.success(t('cms.common.reordered')),
    onError: (e) => {
      toast.error(e)
      qc.invalidateQueries({ queryKey: KEY })
    },
  })
  const remove = useMutation({
    mutationFn: (id) => faqsApi.remove(id),
    onSuccess: () => {
      toast.success(t('cms.common.deleted'))
      qc.invalidateQueries({ queryKey: ['admin', 'cms', 'faqs'] })
    },
    onError: (e) => toast.error(e),
  })
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const ids = visible.map((f) => f.id)
    const moved = arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id))
    const byId = Object.fromEntries(items.map((f) => [f.id, f]))
    // Re-insert the moved subset into the full list at the positions the subset occupied.
    const slots = items.map((f, i) => (ids.includes(f.id) ? i : -1)).filter((i) => i >= 0)
    const next = [...items]
    slots.forEach((slot, k) => (next[slot] = byId[moved[k]]))
    setItems(next)
    reorder.mutate(next.map((f) => f.id))
  }

  return (
    <>
      <PageHeader
        title={t('cms.faq.title')}
        subtitle={t('cms.faq.subtitle')}
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, faq: null })}>
            {t('cms.faq.new')}
          </Button>
        }
      >
        <CmsTabs />
      </PageHeader>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SectionCard
            title={t('cms.faq.title')}
            subtitle={t('cms.faq.reorderHint')}
          >
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              {[{ id: 'all', name: t('cms.faq.all') }, ...categories, { id: 'none', name: t('cms.faq.uncategorized') }].map((c) => (
                <Chip key={c.id} label={c.name} clickable color={category === c.id ? 'primary' : 'default'} variant={category === c.id ? 'filled' : 'outlined'} onClick={() => setCategory(c.id)} />
              ))}
            </Stack>
            {faqsQ.isLoading ? (
              <TableSkeleton rows={6} columns={2} />
            ) : faqsQ.isError ? (
              <ErrorState compact error={faqsQ.error} onRetry={faqsQ.refetch} />
            ) : !visible.length ? (
              <EmptyState compact icon={<QuizRoundedIcon />} title={t('cms.faq.empty')} description={t('cms.faq.emptyText')} action={{ label: t('cms.faq.new'), onClick: () => setDialog({ open: true, faq: null }) }} />
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={visible.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                  <Stack spacing={1}>
                    {visible.map((f) => (
                      <FaqRow
                        key={f.id}
                        faq={f}
                        onEdit={() => setDialog({ open: true, faq: f })}
                        onDelete={async () => (await confirm({ title: t('cms.faq.deleteConfirm'), description: f.question, destructive: true })) && remove.mutate(f.id)}
                      />
                    ))}
                  </Stack>
                </SortableContext>
              </DndContext>
            )}
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionCard title={t('cms.faq.categories')} sx={{ borderColor: alpha(theme.palette.text.primary, 0.08) }}>
            <TaxonomyManager api={faqCategoriesApi} queryKey={['admin', 'cms', 'faq-categories', 'manage']} addLabel={t('cms.faq.newCategory')} />
          </SectionCard>
        </Grid>
      </Grid>
      <FaqDialog open={dialog.open} faq={dialog.faq} categories={categories} onClose={() => setDialog({ open: false, faq: null })} />
    </>
  )
}
