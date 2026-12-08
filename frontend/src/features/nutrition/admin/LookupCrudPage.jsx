import { useEffect, useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import { FormColorPicker, FormNumberField, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { ScopeBadge } from './FoodsPage'

function EditDialog({ config, row, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { control, handleSubmit, setError } = useForm({ defaultValues: config.toForm(row) })
  const onServerError = useServerErrors(setError)
  const m = useMutation({
    mutationFn: (v) => (row ? config.api.update(row.id, config.toPayload(v)) : config.api.create(config.toPayload(v))),
    onError: onServerError,
    onSuccess: () => { toast.success(t('nutrition.admin.saved')); onSaved() },
  })
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="lookup-title" component="form" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
      <DialogTitle id="lookup-title">{row ? config.editTitle : config.newTitle}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <FormTranslatableField name="name" control={control} label={t('nutrition.admin.name')} requiredLocales={['en']} />
          <Grid container spacing={2}>
            {config.fields.map((f) => (
              <Grid key={f.name} size={{ xs: 12, sm: 6 }}>
                {f.type === 'number' ? <FormNumberField name={f.name} control={control} label={t(f.label)} min={0} step={f.step} />
                  : f.type === 'color' ? <FormColorPicker name={f.name} control={control} label={t(f.label)} />
                  : <FormTextField name={f.name} control={control} label={t(f.label)} required={f.required} helperText={f.help && t(f.help)} />}
              </Grid>
            ))}
          </Grid>
          <FormSwitch name="is_active" control={control} label={t('nutrition.admin.active')} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button color="inherit" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" variant="contained" disabled={m.isPending}>{t('common.save')}</Button>
      </DialogActions>
    </Dialog>
  )
}

/** Generic list + dialog CRUD for shared-library lookups (food categories, serving units). */
export default function LookupCrudPage({ config }) {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [dialog, setDialog] = useState(null) // { row? }
  const refresh = () => { qc.invalidateQueries({ queryKey: config.queryKey }); qc.invalidateQueries({ queryKey: ['nutrition'] }) }
  const remove = async (row) => { try { await config.api.remove(row.id); toast.success(t('nutrition.admin.deleted')); refresh() } catch (e) { toast.error(e) } }
  return (
    <>
      <PageHeader title={config.title} subtitle={config.subtitle} />
      <DataTable
        queryKey={config.queryKey}
        fetcher={config.api.list}
        defaultSort="sort_order"
        columns={[
          { field: 'name', headerName: t('nutrition.admin.name'), primary: true, render: (r) => <Typography sx={{ fontWeight: 700 }}>{r.name}</Typography> },
          ...config.columns(t),
          { field: 'scope', headerName: t('nutrition.admin.scope'), render: (r) => <ScopeBadge scope={r.scope} editable={r.editable} /> },
          { field: 'is_active', headerName: t('common.status'), hideOnMobile: true, render: (r) => <StatusChip status={r.is_active ? 'active' : 'inactive'} map={{ active: { color: 'success' }, inactive: { color: 'default' } }} /> },
        ]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setDialog({ row }), hidden: !row.editable },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, hidden: !row.editable, confirm: { destructive: true, description: row.name }, onClick: () => remove(row) },
        ]}
        onRowClick={(row) => row.editable && setDialog({ row })}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>{config.newTitle}</Button>}
        emptyState={{ icon: <CategoryRoundedIcon />, title: config.emptyTitle, description: config.emptyText, action: { label: config.newTitle, onClick: () => setDialog({}) } }}
      />
      {dialog && <EditDialog key={dialog.row?.id || 'new'} config={config} row={dialog.row} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); refresh() }} />}
    </>
  )
}
