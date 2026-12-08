import { useEffect, useState } from 'react'
import {
  Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Stack, Tab, Tabs, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import DynamicFormRoundedIcon from '@mui/icons-material/DynamicFormRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { TableSkeleton } from '../../../components/feedback/LoadingState'
import { FormDynamicField, FormRepeater, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import SortableList from '../shared/SortableList'
import { AdminPageHeader, Badge } from '../shared/ui'
import { CUSTOM_FIELD_ENTITIES, CUSTOM_FIELD_TYPES, cleanTranslatable, translatable } from '../shared/constants'
import { customFieldsApi } from '../api'

function LivePreview({ control, lang }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const v = useWatch({ control })
  const preview = useForm({ defaultValues: { preview: {} } })
  const key = v.key || 'field'
  const options = (v.options || []).filter((o) => o.value).map((o) => ({ value: o.value, label: o.label?.[lang] || o.label?.en || o.value }))
  return (
    <Box sx={{ p: 2, borderRadius: 3, border: `1px dashed ${theme.fc.borderStrong}`, bgcolor: theme.fc.surface.sunken, height: '100%' }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <VisibilityRoundedIcon fontSize="small" color="primary" />
        <Typography variant="eyebrow" color="text.secondary">{t('admin.customFields.preview')}</Typography>
      </Stack>
      <FormDynamicField
        key={`${v.type}-${key}-${options.length}`}
        control={preview.control}
        namePrefix="preview"
        definition={{ key, type: v.type || 'text', label: v.label?.[lang] || v.label?.en || t('admin.customFields.untitled'), options, required: v.is_required, help: v.help_text?.[lang] || v.help_text?.en }}
      />
      <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
        {v.is_required && <Badge color="error">{t('admin.customFields.required')}</Badge>}
        {v.visible_to_player && <Badge color="info">{t('admin.customFields.visibleToPlayer')}</Badge>}
      </Stack>
    </Box>
  )
}

function FieldDialog({ entity, row, open, onClose }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { control, handleSubmit, setError, reset } = useForm()
  const onErr = useServerErrors(setError)
  const type = useWatch({ control, name: 'type' })
  const hasOptions = type === 'select' || type === 'multiselect'
  const m = useMutation({
    mutationFn: (v) => {
      const payload = {
        entity_type: entity, key: v.key, type: v.type, label: cleanTranslatable(v.label), help_text: cleanTranslatable(v.help_text),
        is_required: v.is_required, is_active: v.is_active, visible_to_player: v.visible_to_player,
        options: hasOptions ? v.options.filter((o) => o.value).map((o) => ({ value: o.value, label: cleanTranslatable(o.label) || { en: o.value } })) : null,
      }
      return row ? customFieldsApi.update(row.id, payload) : customFieldsApi.create(payload)
    },
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'custom-fields'] })
      onClose()
    },
    onError: onErr,
  })
  const init = () =>
    reset({
      key: row?.key || '', type: row?.type || 'text', label: translatable(row, 'label'), help_text: translatable(row, 'help_text'),
      is_required: row?.is_required ?? false, is_active: row?.is_active ?? true, visible_to_player: row?.visible_to_player ?? false,
      options: (row?.options || []).map((o) => ({ value: o.value, label: { en: '', ar: '', ...(o.translations || { en: o.label }) } })),
    })
  return (
    <Dialog open={open} onClose={m.isPending ? undefined : onClose} fullWidth maxWidth="md" TransitionProps={{ onEnter: init }}>
      <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <DialogTitle>{row ? t('admin.customFields.edit') : t('admin.customFields.new')} · {t(`admin.customFields.entities.${entity}`)}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <FormTextField control={control} name="key" label={t('admin.customFields.key')} required disabled={Boolean(row)} helperText={t('admin.customFields.keyHint')}
                    rules={{ pattern: { value: /^[a-z][a-z0-9_]*$/, message: t('admin.customFields.keyInvalid') } }} slotProps={{ htmlInput: { dir: 'ltr', maxLength: 64 } }} />
                  <FormSelect control={control} name="type" label={t('admin.customFields.type')} options={CUSTOM_FIELD_TYPES.map((x) => ({ value: x, label: t(`admin.customFields.types.${x}`) }))} />
                </Box>
                <FormTranslatableField control={control} name="label" label={t('admin.customFields.label')} requiredLocales={['en']} />
                <FormTranslatableField control={control} name="help_text" label={t('admin.customFields.help')} requiredLocales={[]} />
                {hasOptions && (
                  <FormRepeater
                    control={control}
                    name="options"
                    label={t('admin.customFields.options')}
                    min={1}
                    max={100}
                    addLabel={t('admin.customFields.addOption')}
                    defaultItem={{ value: '', label: { en: '', ar: '' } }}
                    renderItem={({ name }) => (
                      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 1.5 }}>
                        <FormTextField control={control} name={`${name}.value`} label={t('admin.customFields.optionValue')} required size="small" slotProps={{ htmlInput: { dir: 'ltr' } }} />
                        <FormTextField control={control} name={`${name}.label.en`} label={`${t('admin.customFields.label')} · EN`} size="small" />
                        <FormTextField control={control} name={`${name}.label.ar`} label={`${t('admin.customFields.label')} · AR`} size="small" slotProps={{ htmlInput: { dir: 'rtl' } }} />
                      </Box>
                    )}
                  />
                )}
                <FormSwitch control={control} name="is_required" label={t('admin.customFields.required')} />
                <FormSwitch control={control} name="visible_to_player" label={t('admin.customFields.visibleToPlayer')} description={t('admin.customFields.visibleToPlayerHint')} />
                <FormSwitch control={control} name="is_active" label={t('status.active')} />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <LivePreview control={control} lang={i18n.language} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={m.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={m.isPending}>{m.isPending ? t('common.saving') : t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function CustomFieldsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()
  const entity = CUSTOM_FIELD_ENTITIES.includes(params.get('entity')) ? params.get('entity') : 'player'
  const [dialog, setDialog] = useState(null)
  const q = useQuery({ queryKey: ['admin', 'custom-fields', 'list', entity], queryFn: () => customFieldsApi.list({ per_page: 100, sort: 'sort_order', filter: { entity_type: entity } }) })
  const [items, setItems] = useState([])
  useEffect(() => setItems((q.data?.data || []).filter((f) => f.entity_type === entity)), [q.data, entity])

  const reorder = async (next) => {
    const prev = items
    setItems(next)
    try {
      await customFieldsApi.reorder(next.filter((f) => f.is_editable).map((f) => f.id))
      toast.success(t('admin.lookups.reordered'))
      qc.invalidateQueries({ queryKey: ['admin', 'custom-fields', 'definitions'] })
    } catch (e) {
      setItems(prev)
      toast.error(e)
    }
  }
  const remove = async (f) => {
    if (!(await confirm({ title: t('admin.customFields.deleteTitle'), description: f.label, destructive: true, consequence: t('admin.customFields.deleteConsequence') }))) return
    try {
      await customFieldsApi.remove(f.id)
      toast.success(t('admin.common.deleted'))
      qc.invalidateQueries({ queryKey: ['admin', 'custom-fields'] })
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <Box>
      <AdminPageHeader title={t('nav.customFields')} subtitle={t('admin.customFields.subtitle')} actions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ row: null })}>{t('admin.customFields.new')}</Button>} />
      <Tabs value={entity} onChange={(_, v) => setParams({ entity: v }, { replace: true })} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        {CUSTOM_FIELD_ENTITIES.map((e) => <Tab key={e} value={e} label={t(`admin.customFields.entities.${e}`)} />)}
      </Tabs>
      <Card>
        {q.isLoading && <Box sx={{ p: 2 }}><TableSkeleton rows={4} columns={3} /></Box>}
        {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
        {q.isSuccess && !items.length && (
          <EmptyState icon={<DynamicFormRoundedIcon />} title={t('admin.customFields.emptyTitle')} description={t('admin.customFields.emptyText')} action={{ label: t('admin.customFields.new'), onClick: () => setDialog({ row: null }) }} />
        )}
        <Box sx={{ p: 1 }}>
          <SortableList
            items={items}
            isDisabled={(f) => !f.is_editable}
            onReorder={reorder}
            renderItem={(f) => (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.25, my: 0.5, borderRadius: 2.5, border: `1px solid ${theme.fc.border}`, opacity: f.is_active ? 1 : 0.55, '&:hover': { borderColor: alpha(theme.palette.primary.main, 0.35) } }}>
                <Box sx={{ px: 1, py: 0.5, borderRadius: 1.5, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', bgcolor: alpha(theme.fc.brand.secondary, 0.14), color: 'secondary.main', minWidth: 88, textAlign: 'center' }}>
                  {t(`admin.customFields.types.${f.type}`, { defaultValue: f.type })}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography sx={{ fontWeight: 650 }}>{f.label}</Typography>
                    {f.is_required && <Badge color="error">{t('admin.customFields.required')}</Badge>}
                    {f.visible_to_player && <Badge color="info">{t('admin.customFields.visibleToPlayer')}</Badge>}
                    {f.is_global && <Badge color="default">{t('admin.lookups.global')}</Badge>}
                    {!f.is_active && <Badge color="default">{t('status.inactive')}</Badge>}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'ui-monospace, monospace' }}>
                    {f.key}{f.options?.length ? ` · ${f.options.map((o) => o.label).join(', ')}` : ''}
                  </Typography>
                </Box>
                {f.is_editable ? (
                  <>
                    <Tooltip title={t('common.edit')}><IconButton size="small" onClick={() => setDialog({ row: f })} aria-label={t('common.edit')}><EditRoundedIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title={t('common.delete')}><IconButton size="small" color="error" onClick={() => remove(f)} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
                  </>
                ) : (
                  <Tooltip title={t('admin.lookups.readOnly')}><LockRoundedIcon fontSize="small" sx={{ color: 'text.disabled', mx: 1 }} /></Tooltip>
                )}
              </Stack>
            )}
          />
        </Box>
      </Card>
      <FieldDialog entity={entity} open={Boolean(dialog)} row={dialog?.row || null} onClose={() => setDialog(null)} />
    </Box>
  )
}
