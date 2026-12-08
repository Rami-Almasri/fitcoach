import { useEffect } from 'react'
import { Alert, Box, Button, Grid2 as Grid, IconButton, Stack, Tooltip, Typography, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DetailSkeleton, ErrorState, PageHeader, SectionCard } from '../../../components'
import { FormAsyncSelect, FormDatePicker, FormNumberField, FormTextField, useServerErrors, useUnsavedChangesGuard } from '../../../components/form'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { invoicesApi, playerOptions } from '../api'
import { money } from '../constants'
import { TotalsRow } from '../components/bits'
import { INV_QK } from './useInvoiceActions'

const emptyItem = () => ({ description: '', quantity: 1, unit_price: null })

function defaultsFor(inv, currency) {
  if (!inv) return { player: null, due_date: null, currency: currency || '', notes: '', discount: null, items: [emptyItem()] }
  return {
    player: inv.player ? { value: inv.player.id, label: inv.player.name } : null,
    due_date: inv.due_date,
    currency: inv.currency || currency || '',
    notes: inv.notes || '',
    discount: inv.discount_total || null,
    items: (inv.items || []).map((i) => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })),
  }
}

function ItemsEditor({ control, currency }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatCurrency } = useFormat()
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = useWatch({ control, name: 'items' }) || []
  return (
    <Box>
      <Stack spacing={1.25}>
        {fields.map((f, i) => {
          const line = money((Number(items[i]?.quantity) || 0) * (Number(items[i]?.unit_price) || 0))
          return (
            <Grid key={f.id} container spacing={1.5} alignItems="flex-start" sx={{ p: 1, borderRadius: 3, border: `1px solid ${theme.fc.border}` }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormTextField name={`items.${i}.description`} control={control} required size="small" label={t('billing.common.description')} slotProps={{ htmlInput: { maxLength: 255 } }} />
              </Grid>
              <Grid size={{ xs: 4, sm: 1.5 }}>
                <FormNumberField name={`items.${i}.quantity`} control={control} required size="small" min={0.01} step={1} label={t('billing.common.qty')} />
              </Grid>
              <Grid size={{ xs: 8, sm: 2 }}>
                <FormNumberField name={`items.${i}.unit_price`} control={control} required size="small" min={0} step={0.01} label={t('billing.common.perUnit')} />
              </Grid>
              <Grid size={{ xs: 12, sm: 2.5 }}>
                <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={0.5} sx={{ minHeight: 40 }}>
                  <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{formatCurrency(line, currency)}</Typography>
                  <Tooltip title={t('common.remove')}>
                    <span>
                      <IconButton size="small" color="error" disabled={fields.length <= 1} onClick={() => remove(i)} aria-label={t('common.remove')}>
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Grid>
            </Grid>
          )
        })}
      </Stack>
      <Button sx={{ mt: 1.5 }} variant="soft" color="inherit" startIcon={<AddRoundedIcon />} disabled={fields.length >= 50} onClick={() => append(emptyItem())}>
        {t('billing.invoices.addItem')}
      </Button>
    </Box>
  )
}

/** Admin › Create or edit a draft invoice. */
export default function InvoiceEditorPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { user } = useAuth()
  const { formatCurrency, formatNumber } = useFormat()
  const gymCurrency = user?.gym?.currency
  const query = useQuery({ queryKey: [...INV_QK, id], queryFn: () => invoicesApi.get(id), enabled: editing })
  const { control, handleSubmit, reset, setError, formState } = useForm({ defaultValues: defaultsFor(null, gymCurrency) })
  const onServerError = useServerErrors(setError, { fieldMap: { player_id: 'player' } })

  useEffect(() => {
    if (query.data) reset(defaultsFor(query.data, gymCurrency))
  }, [query.data, gymCurrency, reset])

  const mutation = useMutation({
    mutationFn: ({ values, finalize }) => {
      const payload = {
        player_id: values.player?.value ?? null,
        due_date: values.due_date || null,
        currency: values.currency ? values.currency.toUpperCase() : null,
        notes: values.notes || null,
        discount: values.discount || null,
        items: values.items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unit_price: Number(i.unit_price) || 0 })),
        ...(finalize ? { status: 'open' } : {}),
      }
      return editing ? invoicesApi.update(id, payload) : invoicesApi.create(payload)
    },
    onSuccess: (inv, { finalize }) => {
      toast.success(finalize ? t('billing.invoices.finalized') : editing ? t('billing.invoices.saved') : t('billing.invoices.created'))
      qc.invalidateQueries({ queryKey: INV_QK })
      navigate(`/admin/invoices/${inv.id}`, { replace: true })
    },
    onError: onServerError,
  })
  useUnsavedChangesGuard(formState.isDirty && !mutation.isSuccess && !mutation.isPending)

  const values = useWatch({ control })
  const currency = (values.currency || gymCurrency || 'USD').toUpperCase()
  const subtotal = money((values.items || []).reduce((s, i) => s + (Number(i?.quantity) || 0) * (Number(i?.unit_price) || 0), 0))
  const discount = Math.min(subtotal, money(values.discount))
  const taxPercent = editing ? Number(query.data?.tax_percent) || 0 : 0
  const tax = money(((subtotal - discount) * taxPercent) / 100)
  const total = money(subtotal - discount + tax)

  if (editing && query.isLoading) return <DetailSkeleton />
  if (editing && query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />
  if (editing && query.data && query.data.status !== 'draft') {
    return <ErrorState title={t('billing.invoices.editTitle')} description={t('billing.invoices.finalizeText')} />
  }

  const submit = (finalize) => handleSubmit((v) => mutation.mutate({ values: v, finalize }))

  return (
    <>
      <PageHeader title={editing ? t('billing.invoices.editTitle') : t('billing.invoices.newTitle')} />
      <Grid container spacing={2.5} component="form" noValidate onSubmit={submit(false)}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2.5}>
            <SectionCard title={t('billing.invoices.details')}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormAsyncSelect name="player" control={control} label={t('billing.invoices.billTo')} fetcher={playerOptions} queryKey={['billing', 'player-options']} mapOption={(r) => ({ value: r.id, label: r.name })} />
                </Grid>
                <Grid size={{ xs: 7, md: 4 }}>
                  <FormDatePicker name="due_date" control={control} label={t('billing.common.dueDate')} />
                </Grid>
                <Grid size={{ xs: 5, md: 2 }}>
                  <FormTextField name="currency" control={control} label={t('billing.common.currency')} rules={{ pattern: { value: /^[A-Za-z]{3}$/, message: 'ISO 4217' } }} slotProps={{ htmlInput: { maxLength: 3, style: { textTransform: 'uppercase' }, dir: 'ltr' } }} />
                </Grid>
              </Grid>
            </SectionCard>
            <SectionCard title={t('billing.invoices.lineItems')}>
              <ItemsEditor control={control} currency={currency} />
            </SectionCard>
            <SectionCard title={t('billing.common.notes')}>
              <FormTextField name="notes" control={control} multiline minRows={3} label={t('billing.common.notes')} slotProps={{ htmlInput: { maxLength: 2000 } }} />
            </SectionCard>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
            <SectionCard variant="accent" title={t('billing.common.total')}>
              <FormNumberField name="discount" control={control} min={0} step={0.01} unit={currency} label={t('billing.invoices.discountAmount')} helperText={t('billing.invoices.discountHelp')} />
              <Box sx={{ mt: 2 }}>
                <TotalsRow label={t('billing.common.subtotal')} value={formatCurrency(subtotal, currency)} />
                {discount > 0 && <TotalsRow label={t('billing.common.discount')} value={`−${formatCurrency(discount, currency)}`} color="success.main" />}
                {taxPercent > 0 && <TotalsRow muted label={t('billing.common.tax', { percent: formatNumber(taxPercent) })} value={formatCurrency(tax, currency)} />}
                <Box sx={{ my: 1, height: '1px', bgcolor: theme.fc.border }} />
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{t('billing.common.total')}</Typography>
                  <Typography variant="stat" className="fc-num" sx={{ fontSize: '2rem' }}>{formatCurrency(total, currency)}</Typography>
                </Stack>
              </Box>
              <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
                {!editing && <>{t('billing.invoices.taxNote')} </>}
                {t('billing.invoices.couponNote')}
              </Alert>
              <Stack spacing={1} sx={{ mt: 2.5 }}>
                <Button type="submit" variant="outlined" color="inherit" disabled={mutation.isPending}>
                  {mutation.isPending ? t('common.saving') : t('billing.invoices.saveDraft')}
                </Button>
                <Button variant="contained" startIcon={<TaskAltRoundedIcon />} disabled={mutation.isPending} onClick={submit(true)}>
                  {t('billing.invoices.saveAndFinalize')}
                </Button>
                <Button color="inherit" onClick={() => navigate(-1)} disabled={mutation.isPending}>{t('common.cancel')}</Button>
              </Stack>
            </SectionCard>
          </Box>
        </Grid>
      </Grid>
    </>
  )
}
