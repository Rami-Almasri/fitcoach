import { useEffect, useRef, useState } from 'react'
import {
  Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Skeleton, Stack, Typography, alpha, useMediaQuery, useTheme,
} from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormAsyncSelect, FormDatePicker, FormNumberField, FormSelect, FormSwitch, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { membershipsApi, playerOptions, plansApi, uuid } from '../api'
import { PAYMENT_METHODS, intervalLabel, ymd } from '../constants'
import CouponField from '../components/CouponField'
import { usePlanPrice } from '../components/PlanCard'
import { TotalsRow } from '../components/bits'

/** Selectable tile (radio semantics). */
export function ChoiceTile({ selected, onClick, icon, title, description, trailing, disabled }) {
  const theme = useTheme()
  const c = theme.fc.brand.primary
  return (
    <ButtonBase
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: '100%',
        height: '100%',
        textAlign: 'start',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        p: 1.5,
        borderRadius: 3,
        border: `1.5px solid ${selected ? c : theme.fc.border}`,
        bgcolor: selected ? alpha(c, 0.08) : 'transparent',
        transition: 'border-color .15s, background-color .15s',
        '&:hover': { borderColor: selected ? c : theme.fc.borderStrong },
        '&.Mui-focusVisible': { boxShadow: theme.fc.focusRing },
      }}
    >
      {icon && <Box sx={{ color: selected ? 'primary.main' : 'text.secondary', display: 'flex', mt: 0.25 }}>{icon}</Box>}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{title}</Typography>
        {description && <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.25 }}>{description}</Typography>}
      </Box>
      {trailing}
      {selected && <CheckCircleRoundedIcon sx={{ color: 'primary.main', fontSize: 18, mt: 0.25 }} />}
    </ButtonBase>
  )
}

const defaults = (player) => ({
  player: player ? { value: player.id, label: player.name } : null,
  plan_id: null,
  payment_mode: 'manual',
  method: 'cash',
  starts_at: ymd(new Date()),
  price: null,
  auto_renew: true,
  notes: '',
})

/**
 * Assign a membership to a player.
 * @param {{ open: boolean, onClose: () => void, onAssigned?: (membership) => void, player?: { id, name } }} props
 */
export default function AssignMembershipDialog({ open, onClose, onAssigned, player }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const toast = useToast()
  const { formatCurrency } = useFormat()
  const price = usePlanPrice()
  const [coupon, setCoupon] = useState(null)
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: defaults(player) })
  const onServerError = useServerErrors(setError, { fieldMap: { player_id: 'player' } })
  const plansQuery = useQuery({ queryKey: ['admin', 'billing', 'plans', 'active'], queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order', filter: { is_active: 1 } }), enabled: open })
  const plans = plansQuery.data?.data || []
  const [planId, mode, playerSel, priceOverride] = useWatch({ control, name: ['plan_id', 'payment_mode', 'player', 'price'] })
  const plan = plans.find((p) => p.id === planId)

  const idemKey = useRef(uuid())
  useEffect(() => {
    if (open) {
      idemKey.current = uuid()
      reset(defaults(player))
      setCoupon(null)
    }
  }, [open, player, reset])

  const mutation = useMutation({
    mutationFn: (v) =>
      membershipsApi.create({
        player_id: v.player?.value,
        plan_id: v.plan_id,
        payment_mode: v.payment_mode,
        method: v.payment_mode === 'manual' ? v.method : null,
        coupon_code: coupon?.code || null,
        starts_at: v.starts_at || null,
        price: v.price === null || v.price === '' ? null : v.price,
        auto_renew: plan?.is_recurring ? v.auto_renew : false,
        notes: v.notes || null,
      }, { headers: { 'Idempotency-Key': idemKey.current } }),
    onSuccess: (m) => {
      toast.success(t('billing.memberships.assignDialog.success'))
      onAssigned?.(m)
    },
    onError: (err) => {
      if (err?.errors?.coupon_code) {
        setCoupon(null)
        toast.error(err.errors.coupon_code[0])
        return
      }
      onServerError(err)
    },
  })

  const subtotal = priceOverride !== null && priceOverride !== '' && priceOverride !== undefined ? Number(priceOverride) : plan?.price
  const showCouponTotals = coupon && (priceOverride === null || priceOverride === '' || priceOverride === undefined)

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} fullScreen={fullScreen} maxWidth="md" fullWidth aria-labelledby="assign-title">
      <DialogTitle id="assign-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ flex: 1 }}>{t('billing.memberships.assignDialog.title')}</Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack component="form" id="assign-form" noValidate spacing={3} onSubmit={handleSubmit((v) => mutation.mutate(v))}>
          <FormAsyncSelect name="player" control={control} required label={t('billing.memberships.assignDialog.player')} fetcher={playerOptions} queryKey={['billing', 'player-options']} mapOption={(r) => ({ value: r.id, label: r.name, raw: r })} />

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{t('billing.memberships.assignDialog.plan')}</Typography>
            {plansQuery.isLoading ? (
              <Grid container spacing={1.25}>{[0, 1, 2, 3].map((i) => <Grid key={i} size={{ xs: 12, sm: 6 }}><Skeleton variant="rounded" height={64} /></Grid>)}</Grid>
            ) : (
              <Controller
                name="plan_id"
                control={control}
                rules={{ required: t('form.required', { defaultValue: 'Required' }) }}
                render={({ field, fieldState }) => (
                  <>
                    <Grid container spacing={1.25} role="radiogroup" aria-label={t('billing.memberships.assignDialog.plan')}>
                      {plans.map((p) => (
                        <Grid key={p.id} size={{ xs: 12, sm: 6 }}>
                          <ChoiceTile
                            selected={field.value === p.id}
                            onClick={() => field.onChange(p.id)}
                            title={p.name}
                            description={intervalLabel(t, p)}
                            trailing={<Typography variant="body2" className="fc-num" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{price(p.price, p.currency)}</Typography>}
                          />
                        </Grid>
                      ))}
                    </Grid>
                    {fieldState.error && <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>{fieldState.error.message}</Typography>}
                  </>
                )}
              />
            )}
          </Box>

          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{t('billing.memberships.assignDialog.paymentMode')}</Typography>
            <Controller
              name="payment_mode"
              control={control}
              render={({ field }) => (
                <Grid container spacing={1.25} role="radiogroup">
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ChoiceTile selected={field.value === 'manual'} onClick={() => field.onChange('manual')} icon={<PaymentsRoundedIcon />} title={t('billing.memberships.assignDialog.manual')} description={t('billing.memberships.assignDialog.manualHelp')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <ChoiceTile selected={field.value === 'pending'} onClick={() => field.onChange('pending')} icon={<ReceiptLongRoundedIcon />} title={t('billing.memberships.assignDialog.pending')} description={t('billing.memberships.assignDialog.pendingHelp')} />
                  </Grid>
                </Grid>
              )}
            />
          </Box>

          <Grid container spacing={2}>
            {mode === 'manual' && (
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormSelect name="method" control={control} label={t('billing.memberships.assignDialog.method')} options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`billing.method.${m}`) }))} />
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormDatePicker name="starts_at" control={control} label={t('billing.memberships.assignDialog.startDate')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormNumberField name="price" control={control} min={0} step={0.01} unit={plan?.currency} label={t('billing.memberships.assignDialog.priceOverride')} helperText={plan ? t('billing.memberships.assignDialog.priceOverrideHelp', { price: formatCurrency(plan.price, plan.currency) }) : ' '} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <CouponField planId={planId} playerId={playerSel?.value} value={coupon} onChange={setCoupon} />
            </Grid>
            {plan?.is_recurring && (
              <Grid size={{ xs: 12 }}>
                <FormSwitch name="auto_renew" control={control} label={t('billing.memberships.assignDialog.autoRenew')} />
              </Grid>
            )}
            <Grid size={{ xs: 12 }}>
              <FormTextField name="notes" control={control} label={t('billing.memberships.assignDialog.notes')} multiline minRows={2} />
            </Grid>
          </Grid>

          {plan && (
            <Box sx={{ p: 2, borderRadius: 3, bgcolor: theme.fc.surface.sunken, border: `1px solid ${theme.fc.border}` }}>
              <Typography variant="eyebrow" color="text.secondary">{t('billing.memberships.assignDialog.summary')}</Typography>
              <Box sx={{ mt: 1 }}>
                <TotalsRow label={plan.name} value={formatCurrency(showCouponTotals ? coupon.subtotal : subtotal, plan.currency)} />
                {showCouponTotals && coupon.discount > 0 && <TotalsRow label={`${t('billing.common.discount')} · ${coupon.code}`} value={`−${formatCurrency(coupon.discount, plan.currency)}`} color="success.main" />}
                {showCouponTotals && coupon.tax > 0 && <TotalsRow muted label={t('billing.common.tax', { percent: coupon.tax_percent })} value={formatCurrency(coupon.tax, plan.currency)} />}
                <Box sx={{ my: 0.75, height: '1px', bgcolor: theme.fc.border }} />
                <TotalsRow strong label={t('billing.common.total')} value={formatCurrency(showCouponTotals ? coupon.total : subtotal, plan.currency)} />
              </Box>
              {mode === 'pending' && <Alert severity="info" variant="outlined" sx={{ mt: 1.5 }}>{t('billing.memberships.assignDialog.pendingHelp')}</Alert>}
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
        <Button type="submit" form="assign-form" variant="contained" disabled={mutation.isPending || !plan}>
          {mutation.isPending ? t('common.working') : t('billing.memberships.assignDialog.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
