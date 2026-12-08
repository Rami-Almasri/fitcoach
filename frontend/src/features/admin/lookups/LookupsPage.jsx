import { useEffect, useState } from 'react'
import {
  Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { TableSkeleton } from '../../../components/feedback/LoadingState'
import { FormColorPicker, FormNumberField, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import SortableList from '../shared/SortableList'
import { AdminPageHeader, Badge, KNOWN_ICONS, LookupIcon } from '../shared/ui'
import { cleanTranslatable, translatable } from '../shared/constants'
import { lookupsAdminApi } from '../api'

function LookupDialog({ type, row, open, onClose }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const api = lookupsAdminApi[type]
  const goals = type === 'training_goals'
  const { control, handleSubmit, setError, reset } = useForm()
  const onErr = useServerErrors(setError)
  const color = useWatch({ control, name: 'color' })
  const icon = useWatch({ control, name: 'icon' })
  const m = useMutation({
    mutationFn: (v) => {
      const payload = { name: cleanTranslatable(v.name), description: cleanTranslatable(v.description), is_active: v.is_active }
      if (v.slug) payload.slug = v.slug
      if (goals) Object.assign(payload, { icon: v.icon || null, color: v.color || null })
      else if (v.rank !== null && v.rank !== '') payload.rank = v.rank
      return row ? api.update(row.id, payload) : api.create(payload)
    },
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      qc.invalidateQueries({ queryKey: ['admin', 'lookups', type] })
      qc.invalidateQueries({ queryKey: ['lookups'] })
      onClose()
    },
    onError: onErr,
  })
  return (
    <Dialog open={open} onClose={m.isPending ? undefined : onClose} fullWidth maxWidth="sm"
      TransitionProps={{ onEnter: () => reset({ name: translatable(row, 'name'), description: translatable(row, 'description'), slug: row?.slug || '', is_active: row?.is_active ?? true, icon: row?.icon || '', color: row?.color || '', rank: row?.rank ?? null }) }}>
      <form onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <DialogTitle>{row ? t('admin.lookups.edit') : t('admin.lookups.new')}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <FormTranslatableField control={control} name="name" label={t('common.name')} requiredLocales={['en']} />
            <FormTranslatableField control={control} name="description" label={t('admin.common.description')} multiline rows={2} requiredLocales={[]} />
            <FormTextField control={control} name="slug" label={t('admin.gyms.slug')} helperText={t('admin.lookups.slugHint')} rules={{ pattern: { value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: t('admin.gyms.slugInvalid') } }} />
            {goals ? (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-start' }}>
                <Box sx={{ flex: 1 }}>
                  <Controller name="icon" control={control} render={({ field }) => (
                    <TextField select fullWidth label={t('admin.lookups.icon')} value={field.value || ''} onChange={field.onChange}>
                      <MenuItem value=""><em>{t('common.none')}</em></MenuItem>
                      {KNOWN_ICONS.map((i) => (
                        <MenuItem key={i} value={i}><Stack direction="row" spacing={1} alignItems="center"><LookupIcon name={i} size={22} color={color || undefined} /><span>{i.replace(/_/g, ' ')}</span></Stack></MenuItem>
                      ))}
                    </TextField>
                  )} />
                </Box>
                <Box sx={{ flex: 1 }}><FormColorPicker control={control} name="color" label={t('admin.lookups.color')} /></Box>
                <LookupIcon name={icon} color={color || undefined} size={56} sx={{ alignSelf: 'center' }} />
              </Stack>
            ) : (
              <FormNumberField control={control} name="rank" label={t('admin.lookups.rank')} min={0} max={255} step={1} helperText={t('admin.lookups.rankHint')} />
            )}
            <FormSwitch control={control} name="is_active" label={t('status.active')} description={t('admin.lookups.activeHint')} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={m.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={m.isPending}>{m.isPending ? t('common.saving') : t('common.save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

/** Drag-reorderable lookup list (training goals / experience levels). Global rows are read-only for gym admins. */
export default function LookupsPage({ type }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const api = lookupsAdminApi[type]
  const [scope, setScope] = useState('all')
  const [dialog, setDialog] = useState(null)
  const q = useQuery({ queryKey: ['admin', 'lookups', type], queryFn: () => api.list({ per_page: 100, sort: 'sort_order' }) })
  const [items, setItems] = useState([])
  useEffect(() => setItems(q.data?.data || []), [q.data])
  const visible = items.filter((x) => scope === 'all' || (scope === 'global' ? x.is_global : !x.is_global))

  const reorder = async (next) => {
    const prev = items
    const merged = scope === 'all' ? next : [...next, ...items.filter((x) => !next.includes(x))]
    setItems(merged)
    try {
      await api.reorder(merged.filter((x) => x.is_editable).map((x) => x.id))
      toast.success(t('admin.lookups.reordered'))
      qc.invalidateQueries({ queryKey: ['lookups'] })
    } catch (e) {
      setItems(prev)
      toast.error(e)
    }
  }
  const remove = async (row) => {
    if (!(await confirm({ title: t('admin.lookups.deleteTitle'), description: row.name, destructive: true, consequence: t('admin.lookups.deleteConsequence') }))) return
    try {
      await api.remove(row.id)
      toast.success(t('admin.common.deleted'))
      qc.invalidateQueries({ queryKey: ['admin', 'lookups', type] })
    } catch (e) {
      toast.error(e)
    }
  }

  return (
    <Box>
      <AdminPageHeader
        title={t(`admin.lookups.${type}`)}
        subtitle={t(`admin.lookups.${type}Subtitle`)}
        actions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ row: null })}>{t('admin.lookups.new')}</Button>}
      />
      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ p: 2, borderBottom: `1px solid ${theme.fc.border}` }}>
          <ToggleButtonGroup size="small" exclusive value={scope} onChange={(_, v) => v && setScope(v)}>
            <ToggleButton value="all">{t('common.all')}</ToggleButton>
            <ToggleButton value="global"><PublicRoundedIcon sx={{ fontSize: 16, marginInlineEnd: 0.5 }} />{t('admin.lookups.global')}</ToggleButton>
            <ToggleButton value="gym"><ApartmentRoundedIcon sx={{ fontSize: 16, marginInlineEnd: 0.5 }} />{t('admin.lookups.gym')}</ToggleButton>
          </ToggleButtonGroup>
          <Typography variant="caption" color="text.secondary" sx={{ marginInlineStart: { sm: 'auto' } }}>{t('admin.lookups.dragHint')}</Typography>
        </Stack>
        {q.isLoading && <Box sx={{ p: 2 }}><TableSkeleton rows={6} columns={3} /></Box>}
        {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
        {q.isSuccess && !visible.length && <EmptyState title={t('admin.lookups.emptyTitle')} description={t('admin.lookups.emptyText')} action={{ label: t('admin.lookups.new'), onClick: () => setDialog({ row: null }) }} />}
        <Box sx={{ p: 1 }}>
          <SortableList
            items={visible}
            isDisabled={(x) => !x.is_editable}
            onReorder={reorder}
            renderItem={(x) => (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.25, my: 0.5, borderRadius: 2.5, border: `1px solid ${theme.fc.border}`, bgcolor: x.is_global ? theme.fc.surface.sunken : theme.fc.surface.paper, opacity: x.is_active ? 1 : 0.6, '&:hover': { borderColor: x.is_editable ? alpha(theme.palette.primary.main, 0.35) : theme.fc.border } }}>
                {type === 'training_goals' ? <LookupIcon name={x.icon} color={x.color} size={38} /> : <Box className="fc-num" sx={{ width: 38, height: 38, borderRadius: 2.5, display: 'grid', placeItems: 'center', fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: 20, bgcolor: alpha(theme.fc.brand.secondary, 0.14), color: 'secondary.main' }}>{x.rank ?? '–'}</Box>}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography sx={{ fontWeight: 650 }}>{x.name}</Typography>
                    {x.is_global ? <Badge color="info"><PublicRoundedIcon sx={{ fontSize: 11 }} />{t('admin.lookups.global')}</Badge> : <Badge color="secondary">{t('admin.lookups.gym')}</Badge>}
                    {!x.is_active && <Badge color="default"><VisibilityOffRoundedIcon sx={{ fontSize: 11 }} />{t('status.inactive')}</Badge>}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                    {x.slug}{x.translations?.name?.ar ? ` · ${x.translations.name.ar}` : ''}{x.description ? ` · ${x.description}` : ''}
                  </Typography>
                </Box>
                {x.is_editable ? (
                  <>
                    <Tooltip title={t('common.edit')}><IconButton size="small" onClick={() => setDialog({ row: x })} aria-label={t('common.edit')}><EditRoundedIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title={t('common.delete')}><IconButton size="small" color="error" onClick={() => remove(x)} aria-label={t('common.delete')}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
                  </>
                ) : (
                  <Tooltip title={t('admin.lookups.readOnly')}><LockRoundedIcon fontSize="small" sx={{ color: 'text.disabled', mx: 1 }} /></Tooltip>
                )}
              </Stack>
            )}
          />
        </Box>
      </Card>
      <LookupDialog type={type} open={Boolean(dialog)} row={dialog?.row || null} onClose={() => setDialog(null)} />
    </Box>
  )
}
