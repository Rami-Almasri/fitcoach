import { useEffect, useState } from 'react'
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography, alpha, useMediaQuery, useTheme } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import CelebrationRoundedIcon from '@mui/icons-material/CelebrationRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { openInvoicePrint, playerBillingApi } from '../api'
import { intervalLabel } from '../constants'
import CouponField from '../components/CouponField'
import { TotalsRow } from '../components/bits'

/**
 * Player self-checkout: review → (coupon) → POST /player/checkout →
 * redirect (hosted payment page) | instructions (manual) | activated (free / 100% coupon).
 * The membership is only activated by the server once payment is confirmed.
 * @param {{ open: boolean, plan: object|null, onClose: () => void, onDone: () => void }} props
 */
export default function CheckoutDialog({ open, plan, onClose, onDone }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const toast = useToast()
  const { formatCurrency } = useFormat()
  const [coupon, setCoupon] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (open) {
      setCoupon(null)
      setResult(null)
    }
  }, [open, plan])

  const mutation = useMutation({
    mutationFn: () => playerBillingApi.checkout({ plan_id: plan.id, coupon_code: coupon?.code || null }),
    onSuccess: (res) => {
      const co = res?.checkout
      if (co?.type === 'redirect' && co.url) {
        setResult({ kind: 'redirect', ...res })
        window.location.assign(co.url)
        return
      }
      const activated = ['active', 'trial'].includes(res?.membership?.status)
      setResult({ kind: activated ? 'activated' : 'instructions', ...res })
      onDone?.()
    },
    onError: (err) => {
      if (err?.errors?.coupon_code) setCoupon(null)
      toast.error(err)
    },
  })

  if (!plan) return null
  const subtotal = coupon ? coupon.subtotal : plan.price
  const total = coupon ? coupon.total : plan.price
  const close = () => (mutation.isPending || result?.kind === 'redirect' ? undefined : onClose())

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="xs" fullWidth aria-labelledby="checkout-title">
      <DialogTitle id="checkout-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ flex: 1 }}>{result?.kind === 'instructions' ? t('billing.player.instructionsTitle') : t('billing.player.checkoutTitle')}</Box>
        {result?.kind !== 'redirect' && <IconButton onClick={onClose} aria-label={t('common.close')} disabled={mutation.isPending}><CloseRoundedIcon /></IconButton>}
      </DialogTitle>
      <DialogContent>
        {!result && (
          <Stack spacing={2.5}>
            <Typography variant="body2" color="text.secondary">{t('billing.player.checkoutText')}</Typography>
            <Box sx={{ p: 2.5, borderRadius: 4, background: theme.fc.gradients.hero, border: `1px solid ${theme.fc.border}` }}>
              <Typography variant="eyebrow" color="primary.main">{t('billing.common.plan')}</Typography>
              <Typography variant="h4" component="p" sx={{ fontWeight: 700, mt: 0.5 }}>{plan.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                <span className="fc-num">{formatCurrency(plan.price, plan.currency)}</span> {intervalLabel(t, plan)}
              </Typography>
              {plan.trial_days > 0 && <Typography variant="caption" sx={{ color: 'secondary.main', fontWeight: 700 }}>{t('billing.plans.trial', { count: plan.trial_days })}</Typography>}
            </Box>
            <CouponField planId={plan.id} value={coupon} onChange={setCoupon} />
            <Box>
              <TotalsRow label={t('billing.common.subtotal')} value={formatCurrency(subtotal, plan.currency)} />
              {coupon?.discount > 0 && <TotalsRow label={`${t('billing.common.discount')} · ${coupon.code}`} value={`−${formatCurrency(coupon.discount, plan.currency)}`} color="success.main" />}
              {coupon?.tax > 0 && <TotalsRow muted label={t('billing.common.tax', { percent: coupon.tax_percent })} value={formatCurrency(coupon.tax, plan.currency)} />}
              <Box sx={{ my: 1, height: '1px', bgcolor: theme.fc.border }} />
              <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{t('billing.common.total')}</Typography>
                <Typography variant="stat" className="fc-num" sx={{ fontSize: '2rem' }}>{formatCurrency(total, plan.currency)}</Typography>
              </Stack>
            </Box>
          </Stack>
        )}

        {result?.kind === 'redirect' && (
          <Stack alignItems="center" spacing={2} sx={{ py: 4 }} role="status">
            <CircularProgress />
            <Typography variant="body2" color="text.secondary">{t('billing.player.redirecting')}</Typography>
          </Stack>
        )}

        {result?.kind === 'activated' && (
          <Stack alignItems="center" textAlign="center" spacing={2} sx={{ py: 3 }} role="status">
            <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', color: 'success.main', bgcolor: alpha(theme.palette.success.main, 0.14), boxShadow: theme.fc.glow(theme.palette.success.main, 0.35) }}>
              <CelebrationRoundedIcon sx={{ fontSize: 36 }} />
            </Box>
            <Typography variant="h5">{t('billing.player.activated')}</Typography>
          </Stack>
        )}

        {result?.kind === 'instructions' && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">{t('billing.player.instructionsText')}</Typography>
            {result.invoice && (
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: 3, bgcolor: theme.fc.surface.sunken }}>
                <ReceiptLongRoundedIcon color="primary" />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">{result.invoice.number || t('billing.common.invoice')}</Typography>
                  <Typography variant="caption" color="text.secondary">{t('billing.common.balance')}</Typography>
                </Box>
                <Typography variant="body1" className="fc-num" sx={{ fontWeight: 800 }}>{formatCurrency(result.invoice.balance ?? result.invoice.total, result.invoice.currency)}</Typography>
              </Stack>
            )}
            {result.checkout?.instructions && (
              <Alert severity="info" icon={false} sx={{ whiteSpace: 'pre-wrap' }}>{result.checkout.instructions}</Alert>
            )}
            {result.invoice?.id && result.invoice.number && (
              <Button variant="outlined" color="inherit" startIcon={<PrintRoundedIcon />} onClick={() => openInvoicePrint(result.invoice.id, 'player').catch((e) => toast.error(e))}>
                {t('billing.common.print')}
              </Button>
            )}
          </Stack>
        )}
      </DialogContent>
      {!result && (
        <DialogActions sx={{ flexDirection: 'column', alignItems: 'stretch', gap: 1, px: 3, pb: 3 }}>
          <Button size="large" variant="contained" startIcon={<LockRoundedIcon />} onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? t('common.working') : Number(total) > 0 ? t('billing.player.payNow') : t('billing.player.confirmJoin')}
          </Button>
        </DialogActions>
      )}
      {(result?.kind === 'activated' || result?.kind === 'instructions') && (
        <DialogActions>
          <Button variant="contained" onClick={onClose}>{t('common.close')}</Button>
        </DialogActions>
      )}
    </Dialog>
  )
}
