import { useEffect, useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Slider, Stack, TextField, Typography, alpha, useTheme } from '@mui/material'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormNumberField, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { paymentsApi } from '../api'
import { money } from '../constants'

/**
 * Partial / full refund with a strong (type-to-confirm) confirmation.
 * @param {{ open: boolean, payment: object|null, onClose: () => void, onRefunded: (payment) => void }} props
 */
export default function RefundDialog({ open, payment, onClose, onRefunded }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const { formatCurrency } = useFormat()
  const max = money(payment?.refundable)
  const { control, handleSubmit, reset, setError, setValue } = useForm({ defaultValues: { amount: max, reason: '' } })
  const onServerError = useServerErrors(setError)
  const [typed, setTyped] = useState('')
  const amount = useWatch({ control, name: 'amount' })
  const word = t('billing.payments.refundDialog.typeToConfirm')

  useEffect(() => {
    if (open) {
      reset({ amount: max, reason: '' })
      setTyped('')
    }
  }, [open, max, reset])

  const mutation = useMutation({
    mutationFn: (v) => paymentsApi.refund(payment.id, { amount: money(v.amount), reason: v.reason || null }),
    onSuccess: (p) => {
      toast.success(t('billing.payments.refundDialog.success'))
      onRefunded?.(p)
    },
    onError: onServerError,
  })

  if (!payment) return null
  const valid = Number(amount) > 0 && Number(amount) <= max
  const err = theme.palette.error.main

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="refund-title">
      <Box sx={{ px: 3, pt: 3 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color: err, bgcolor: alpha(err, 0.12), border: `1px solid ${alpha(err, 0.25)}` }}>
          <UndoRoundedIcon />
        </Box>
      </Box>
      <DialogTitle id="refund-title" sx={{ pt: 2 }}>{t('billing.payments.refundDialog.title')}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="refund-form" noValidate spacing={2} onSubmit={handleSubmit((v) => mutation.mutate(v))}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1 }}>
              <FormNumberField
                name="amount"
                control={control}
                required
                min={0.01}
                max={max}
                step={0.01}
                unit={payment.currency}
                label={t('billing.payments.refundDialog.amount')}
                helperText={t('billing.payments.refundDialog.max', { amount: formatCurrency(max, payment.currency) })}
                rules={{ max: { value: max, message: t('billing.payments.refundDialog.tooMuch') }, min: { value: 0.01, message: t('billing.payments.refundDialog.tooMuch') } }}
              />
            </Box>
            <Button variant="soft" color="inherit" sx={{ mt: 1 }} onClick={() => setValue('amount', max, { shouldValidate: true })}>
              {t('billing.payments.refundDialog.full')}
            </Button>
          </Stack>
          <Box sx={{ px: 1 }}>
            <Slider
              size="small"
              min={0}
              max={max}
              step={max > 100 ? 1 : 0.01}
              value={Math.min(Number(amount) || 0, max)}
              onChange={(_, v) => setValue('amount', money(v), { shouldValidate: true })}
              aria-label={t('billing.payments.refundDialog.amount')}
              color="error"
            />
          </Box>
          <FormTextField name="reason" control={control} label={t('billing.payments.refundDialog.reason')} placeholder={t('billing.payments.refundDialog.reasonPlaceholder')} slotProps={{ htmlInput: { maxLength: 500 } }} />
          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: alpha(err, 0.08), border: `1px solid ${alpha(err, 0.2)}` }}>
            <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 500 }}>{t('billing.payments.refundDialog.consequence')}</Typography>
          </Box>
          <TextField size="small" label={t('confirm.typeToConfirm', { text: word })} value={typed} onChange={(e) => setTyped(e.target.value)} slotProps={{ htmlInput: { dir: 'ltr', autoComplete: 'off' } }} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
        <Button type="submit" form="refund-form" variant="contained" color="error" disabled={mutation.isPending || !valid || typed.trim() !== word}>
          {mutation.isPending ? t('common.working') : t('billing.payments.refundDialog.confirmLabel', { amount: formatCurrency(amount || 0, payment.currency) })}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
