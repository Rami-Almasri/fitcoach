import { useEffect, useRef } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormNumberField, FormSelect, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { invoicesApi, uuid } from '../api'
import { PAYMENT_METHODS, money, ymd } from '../constants'

/**
 * Record a staff-confirmed manual payment against an invoice.
 * Sends an `Idempotency-Key` (one uuid per dialog session) so double-submits / retries never double-charge.
 * @param {{ open: boolean, invoice: object|null, onClose: () => void, onRecorded: (result) => void }} props
 */
export default function RecordPaymentDialog({ open, invoice, onClose, onRecorded }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const { formatCurrency } = useFormat()
  const key = useRef(uuid())
  const balance = money(invoice?.balance)
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: { amount: balance, method: 'cash', paid_at: ymd(new Date()), notes: '' } })
  const onServerError = useServerErrors(setError, { fieldMap: { idempotency_key: 'amount' } })
  const amount = useWatch({ control, name: 'amount' })

  useEffect(() => {
    if (open) {
      key.current = uuid()
      reset({ amount: balance, method: 'cash', paid_at: ymd(new Date()), notes: '' })
    }
  }, [open, balance, reset])

  const mutation = useMutation({
    mutationFn: (v) => invoicesApi.recordPayment(invoice.id, { amount: money(v.amount), method: v.method, paid_at: v.paid_at || null, notes: v.notes || null }, key.current),
    onSuccess: (res) => {
      if (res?.replayed) toast.info(t('billing.invoices.recordDialog.replayed'))
      else toast.success(t('billing.common.paymentRecorded'))
      onRecorded?.(res)
    },
    onError: onServerError,
  })

  if (!invoice) return null
  const c = theme.palette.success.main
  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="record-title">
      <Box sx={{ px: 3, pt: 3 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color: c, bgcolor: alpha(c, 0.12), border: `1px solid ${alpha(c, 0.25)}` }}>
          <PaymentsRoundedIcon />
        </Box>
      </Box>
      <DialogTitle id="record-title" sx={{ pt: 2 }}>{t('billing.invoices.recordDialog.title')}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">{t('billing.invoices.recordDialog.text')}</Typography>
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 2, p: 1.5, borderRadius: 2.5, bgcolor: theme.fc.surface.sunken }}>
          <Typography variant="body2" color="text.secondary">{invoice.number || t('billing.invoices.draftNumber')} · {t('billing.common.balance')}</Typography>
          <Typography variant="body2" className="fc-num" sx={{ fontWeight: 800 }}>{formatCurrency(balance, invoice.currency)}</Typography>
        </Stack>
        <Grid container spacing={2} component="form" id="record-form" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))} sx={{ mt: 1 }}>
          <Grid size={{ xs: 12 }}>
            <FormNumberField name="amount" control={control} required min={0.01} max={balance || undefined} step={0.01} unit={invoice.currency} label={t('billing.invoices.recordDialog.amount')} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormSelect name="method" control={control} required label={t('billing.invoices.recordDialog.method')} options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`billing.method.${m}`) }))} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormDatePicker name="paid_at" control={control} label={t('billing.invoices.recordDialog.paidAt')} disableFuture />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormTextField name="notes" control={control} label={t('billing.invoices.recordDialog.notes')} multiline minRows={2} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
        <Button type="submit" form="record-form" variant="contained" color="success" disabled={mutation.isPending || !(Number(amount) > 0)}>
          {mutation.isPending ? t('common.working') : t('billing.invoices.recordDialog.submit', { amount: formatCurrency(amount || 0, invoice.currency) })}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
