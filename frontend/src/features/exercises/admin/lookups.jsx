import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, LinearProgress, MenuItem, Skeleton, Stack, Switch, TextField, Typography,
} from '@mui/material'
import SwapVertRoundedIcon from '@mui/icons-material/SwapVertRounded'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ErrorState } from '../../../components'
import { FormColorPicker, FormImageUpload, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import SortableList from '../components/SortableList'
import { CATEGORY_ICONS, CategoryIcon } from '../components/meta'
import { tr } from './shared'

/** Invalidates admin + read caches for a lookup. */
export function useLookupRefresh(queryKey) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey })
    qc.invalidateQueries({ queryKey: ['exlib'] })
  }
}

/** Splits a File out of the payload: JSON first (so empty values are sent faithfully), then a multipart upload. */
export async function saveWithImage(api, id, payload, fileKey = 'image') {
  const { [fileKey]: file, ...rest } = payload
  if (typeof file === 'string') delete rest[fileKey]
  let saved = id ? await api.update(id, rest) : await api.create(rest)
  if (file instanceof File) saved = await api.update(saved.id, { [fileKey]: file })
  return saved
}

/**
 * Create / edit dialog for equipment, categories and movement patterns.
 * @param {{ kind: 'equipment'|'categories'|'patterns', api, row?: object|null, open: boolean, onClose, onSaved }} props
 */
export function LookupDialog({ kind, api, row, open, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const isEdit = Boolean(row?.id)
  const detail = useQuery({ queryKey: ['admin', 'lookup', kind, row?.id], queryFn: () => api.get(row.id), enabled: open && isEdit })
  const defaults = useMemo(() => {
    const d = detail.data || row || {}
    return {
      name: tr(d, 'name'),
      description: tr(d, 'description'),
      slug: d.slug || '',
      is_active: d.is_active ?? true,
      image: d.image_url || null,
      weight_applicable: d.weight_applicable ?? false,
      icon: d.icon || '',
      color: d.color || '',
    }
  }, [detail.data, row])
  const { control, handleSubmit, setError, reset, watch } = useForm({ defaultValues: defaults })
  useEffect(() => {
    if (open) reset(defaults)
  }, [open, defaults, reset])
  const onServerError = useServerErrors(setError)
  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { name: v.name, description: v.description, slug: v.slug || null, is_active: v.is_active }
      if (kind === 'equipment') {
        payload.weight_applicable = v.weight_applicable
        payload.image = v.image
        if (v.image === null && row?.image_url) payload.remove_image = true
      }
      if (kind === 'categories') {
        payload.icon = v.icon || null
        payload.color = v.color || null
      }
      return saveWithImage(api, row?.id, payload)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? t('exercises.lookups.saved') : t('exercises.lookups.createdMsg'))
      onSaved?.(saved)
    },
    onError: onServerError,
  })
  const color = watch('color')

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
        <DialogTitle>{isEdit ? row.name : t(`exercises.lookups.${kind}.new`)}</DialogTitle>
        {detail.isFetching && <LinearProgress sx={{ mx: 3, height: 2 }} />}
        <DialogContent>
          <Stack spacing={2.25} sx={{ pt: 1 }}>
            {kind === 'equipment' && <FormImageUpload name="image" control={control} label={t('exercises.lookups.fields.image')} aspect="4 / 3" />}
            <FormTranslatableField name="name" control={control} label={t('exercises.lookups.fields.name')} />
            <FormTranslatableField name="description" control={control} label={t('exercises.lookups.fields.description')} multiline rows={2} requiredLocales={[]} />
            {kind === 'categories' && (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="icon"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        select
                        label={t('exercises.lookups.fields.icon')}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value)}
                        slotProps={{ select: { renderValue: (v) => (v ? <Stack direction="row" spacing={1} alignItems="center"><CategoryIcon icon={v} fontSize="small" sx={{ color: color || 'inherit' }} /><span>{v}</span></Stack> : '') } }}
                      >
                        <MenuItem value="">
                          <em>{t('common.none')}</em>
                        </MenuItem>
                        {Object.keys(CATEGORY_ICONS).map((k) => (
                          <MenuItem key={k} value={k}>
                            <CategoryIcon icon={k} fontSize="small" />
                            {k}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormColorPicker name="color" control={control} label={t('exercises.lookups.fields.color')} />
                </Grid>
              </Grid>
            )}
            {kind === 'equipment' && <FormSwitch name="weight_applicable" control={control} label={t('exercises.lookups.fields.weightApplicable')} description={t('exercises.lookups.fields.weightApplicableHelp')} />}
            <FormTextField name="slug" control={control} label={t('exercises.lookups.fields.slug')} helperText={t('exercises.admin.fields.slugHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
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

/** Dialog that loads every editable row (sorted) and lets the admin drag them into order. */
export function ReorderDialog({ open, onClose, api, queryKey, title, renderLabel }) {
  const { t } = useTranslation()
  const toast = useToast()
  const refresh = useLookupRefresh(queryKey)
  const query = useQuery({ queryKey: [...queryKey, 'reorder'], queryFn: () => api.list({ per_page: 100, sort: 'sort_order' }), enabled: open })
  const [rows, setRows] = useState([])
  useEffect(() => setRows(query.data?.data || []), [query.data])
  const mutation = useMutation({
    mutationFn: () => api.reorder(rows.filter((r) => r.can_edit !== false).map((r) => r.id)),
    onSuccess: () => (toast.success(t('exercises.lookups.reordered')), refresh(), onClose()),
    onError: (e) => toast.error(e),
  })
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {query.isLoading ? (
          <Stack spacing={1}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={44} />)}</Stack>
        ) : query.isError ? (
          <ErrorState compact error={query.error} onRetry={query.refetch} />
        ) : (
          <SortableList
            items={rows}
            onReorder={setRows}
            gap={0.75}
            disabled={(r) => r.can_edit === false}
            renderItem={(r, handle) => (
              <Card sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 0.75, paddingInlineEnd: 1.5, opacity: r.can_edit === false ? 0.55 : 1 }}>
                {handle || <Box sx={{ width: 34 }} />}
                {renderLabel ? renderLabel(r) : <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.name}</Typography>}
              </Card>
            )}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" onClick={() => mutation.mutate()} disabled={mutation.isPending || !rows.length}>
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function ReorderButton({ onClick }) {
  const { t } = useTranslation()
  return (
    <Button variant="outlined" color="inherit" startIcon={<SwapVertRoundedIcon />} onClick={onClick}>
      {t('exercises.lookups.dragToReorder')}
    </Button>
  )
}

export function TrashedToggle({ checked, onChange }) {
  const { t } = useTranslation()
  return <FormControlLabel control={<Switch size="small" checked={checked} onChange={(e) => onChange(e.target.checked)} />} label={<Typography variant="body2">{t('exercises.lookups.showDeleted')}</Typography>} sx={{ m: 0, gap: 0.5 }} />
}
