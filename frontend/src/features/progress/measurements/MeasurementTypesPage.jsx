import { useState } from 'react'
import { Box, Button, Chip, IconButton, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Tooltip, Typography, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import StraightenRoundedIcon from '@mui/icons-material/StraightenRounded'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useCan } from '../../../app/AuthProvider'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import SortableList from '../../admin/shared/SortableList'
import { adminMeasurementTypesApi as api } from '../api'
import '../i18n'

const KINDS = ['length', 'weight', 'percent', 'count', 'custom']
const EMPTY = { name: { en: '', ar: '' }, unit_kind: 'length', default_unit: '', is_active: true }

function TypeDialog({ open, row, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: EMPTY })
  const onServerError = useServerErrors(setError)
  const [loadedFor, setLoadedFor] = useState(null)
  if (open && loadedFor !== (row?.id ?? 'new')) {
    setLoadedFor(row?.id ?? 'new')
    reset(row ? { name: row.translations?.name || { en: row.name, ar: '' }, unit_kind: row.unit_kind, default_unit: row.default_unit || '', is_active: row.is_active } : EMPTY)
  }
  if (!open && loadedFor !== null) setLoadedFor(null)
  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { name: v.name, unit_kind: v.unit_kind, default_unit: v.default_unit || null, is_active: Boolean(v.is_active) }
      return row ? api.update(row.id, payload) : api.create(payload)
    },
    onSuccess: () => { toast.success(t('progress.types.saved')); qc.invalidateQueries({ queryKey: ['progress', 'admin-types'] }); qc.invalidateQueries({ queryKey: ['progress', 'measurement-types'] }); onClose() },
    onError: onServerError,
  })
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{t(row ? 'progress.types.edit' : 'progress.types.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormTranslatableField name="name" control={control} label={t('progress.types.name')} requiredLocales={['en']} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormSelect name="unit_kind" control={control} label={t('progress.types.unitKind')} options={KINDS.map((k) => ({ value: k, label: t(`progress.types.kind.${k}`) }))} />
              <FormTextField name="default_unit" control={control} label={t('progress.types.defaultUnit')} inputProps={{ maxLength: 16 }} />
            </Stack>
            <FormSwitch name="is_active" control={control} label={t('progress.types.active')} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={mutation.isPending}>{t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

/** Admin: measurement type CRUD with drag reorder (lookups.manage). */
export default function MeasurementTypesPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const canManage = useCan('lookups.manage')
  const [dialog, setDialog] = useState({ open: false, row: null })
  const [order, setOrder] = useState(null)
  const q = useQuery({ queryKey: ['progress', 'admin-types'], queryFn: () => api.list({ per_page: 100, sort: 'sort_order' }) })
  const rows = order || q.data?.data || []

  const reorder = async (next) => {
    setOrder(next)
    try {
      await api.reorder(next.map((x) => x.id))
      toast.success(t('progress.types.reordered'))
      await qc.invalidateQueries({ queryKey: ['progress'] })
    } catch (e) { toast.error(e) }
    setOrder(null)
  }
  const remove = async (row) => {
    if (!(await confirm({ title: t('progress.types.deleteTitle'), description: row.name, destructive: true }))) return
    try { await api.remove(row.id); toast.success(t('progress.types.deleted')); qc.invalidateQueries({ queryKey: ['progress'] }) } catch (e) { toast.error(e) }
  }

  const newBtn = canManage && <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, row: null })}>{t('progress.types.new')}</Button>
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.types.title')} subtitle={t('progress.types.subtitle')} actions={newBtn} />
      {q.isLoading ? <CardsSkeleton count={4} /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : rows.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<StraightenRoundedIcon />} title={t('progress.types.emptyTitle')} description={t('progress.types.emptyText')} action={canManage ? { label: t('progress.types.new'), onClick: () => setDialog({ open: true, row: null }) } : undefined} /></SectionCard>
      ) : (
        <SectionCard flush>
          <SortableList
            items={rows} isDisabled={(r) => !canManage || !r.can_edit} onReorder={reorder}
            renderItem={(r) => (
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ py: 1.25, paddingInlineEnd: 1.5, borderBottom: `1px solid ${theme.fc.border}`, opacity: r.is_active ? 1 : 0.55 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{r.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{t(`progress.types.kind.${r.unit_kind}`)} · {r.display_unit || r.default_unit || '—'} · {r.slug}</Typography>
                </Box>
                {r.is_global && <Tooltip title={t('progress.types.platformHint')}><Chip size="small" label={t('progress.types.platform')} /></Tooltip>}
                {!r.is_active && <Chip size="small" variant="outlined" label={t('progress.inactive')} />}
                {canManage && r.can_edit && (
                  <>
                    <IconButton size="small" aria-label={t('common.edit')} onClick={() => setDialog({ open: true, row: r })}><EditRoundedIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" aria-label={t('common.delete')} onClick={() => remove(r)}><DeleteRoundedIcon fontSize="small" /></IconButton>
                  </>
                )}
              </Stack>
            )}
          />
        </SectionCard>
      )}
      <TypeDialog open={dialog.open} row={dialog.row} onClose={() => setDialog({ open: false, row: null })} />
    </Stack>
  )
}
