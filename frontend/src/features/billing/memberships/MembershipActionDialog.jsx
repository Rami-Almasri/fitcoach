import { useEffect } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded'
import PauseCircleRoundedIcon from '@mui/icons-material/PauseCircleRounded'
import PlayCircleRoundedIcon from '@mui/icons-material/PlayCircleRounded'
import CancelRoundedIcon from '@mui/icons-material/CancelRounded'
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded'
import MoreTimeRoundedIcon from '@mui/icons-material/MoreTimeRounded'
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormNumberField, FormSelect, FormTextField, useServerErrors } from '../../../components/form'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { membershipsApi, plansApi } from '../api'
import { PAYMENT_METHODS, intervalLabel } from '../constants'
import { ChoiceTile } from './AssignMembershipDialog'

export const ACTION_ICONS = {
  'change-plan': <SwapHorizRoundedIcon />,
  pause: <PauseCircleRoundedIcon />,
  resume: <PlayCircleRoundedIcon />,
  cancel: <CancelRoundedIcon />,
  renew: <AutorenewRoundedIcon />,
  extend: <MoreTimeRoundedIcon />,
}

const LIVE = ['trial', 'active', 'past_due', 'paused']

/** Lifecycle actions the membership currently allows (driven by `allowed_transitions`). */
export function availableActions(m) {
  if (!m) return []
  const can = new Set(m.allowed_transitions || [])
  const out = []
  if (LIVE.includes(m.status) || m.status === 'pending') out.push('change-plan')
  if (can.has('paused') && m.status !== 'paused') out.push('pause')
  if (m.status === 'paused' && can.has('active')) out.push('resume')
  if (can.has('active') && ['active', 'expired', 'past_due'].includes(m.status)) out.push('renew')
  if (LIVE.includes(m.status)) out.push('extend')
  if (can.has('cancelled')) out.push('cancel')
  return out
}

const defaultsFor = (action, m) => {
  switch (action) {
    case 'change-plan': return { plan_id: '', price: null }
    case 'pause': return { resume_at: null, reason: '' }
    case 'cancel': return { immediately: m?.cancel_at_period_end || !m?.current_period_end, reason: '' }
    case 'renew': return { payment_mode: 'manual', method: 'cash' }
    case 'extend': return { days: 7, reason: '' }
    default: return {}
  }
}

/**
 * Dialog for one lifecycle action on a membership.
 * @param {{ open: boolean, action: string|null, membership: object, onClose: () => void, onDone: (m) => void }} props
 */
export default function MembershipActionDialog({ open, action, membership: m, onClose, onDone }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const { formatDate, formatCurrency } = useFormat()
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: defaultsFor(action, m) })
  const onServerError = useServerErrors(setError)
  const plansQuery = useQuery({
    queryKey: ['admin', 'billing', 'plans', 'active'],
    queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order', filter: { is_active: 1 } }),
    enabled: open && action === 'change-plan',
  })
  const watch = useWatch({ control })

  useEffect(() => {
    if (open) reset(defaultsFor(action, m))
  }, [open, action, m, reset])

  const mutation = useMutation({
    mutationFn: (v) => {
      const payload = { ...v }
      if (action === 'change-plan' && (payload.price === null || payload.price === '')) delete payload.price
      if (action === 'renew' && payload.payment_mode !== 'manual') delete payload.method
      Object.keys(payload).forEach((k) => (payload[k] === '' || payload[k] === null) && delete payload[k])
      return membershipsApi.transition(m.id, action, payload)
    },
    onSuccess: (res) => {
      toast.success(t('billing.memberships.dialogs.done'))
      onDone?.(res)
    },
    onError: onServerError,
  })

  if (!action || !m) return null
  const destructive = action === 'cancel'
  const titles = {
    'change-plan': t('billing.memberships.dialogs.changePlanTitle'), pause: t('billing.memberships.dialogs.pauseTitle'), resume: t('billing.memberships.dialogs.resumeTitle'),
    cancel: t('billing.memberships.dialogs.cancelTitle'), renew: t('billing.memberships.dialogs.renewTitle'), extend: t('billing.memberships.dialogs.extendTitle'),
  }
  const accent = destructive ? theme.palette.error.main : theme.fc.brand.primary
  const newEnd = action === 'extend' && m.current_period_end && watch.days > 0 ? new Date(new Date(m.current_period_end).getTime() + watch.days * 86400000) : null
  const plans = (plansQuery.data?.data || []).filter((p) => p.id !== m.plan_id)

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} maxWidth="sm" fullWidth aria-labelledby="ms-action-title">
      <Box sx={{ px: 3, pt: 3 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color: accent, bgcolor: alpha(accent, 0.12), border: `1px solid ${alpha(accent, 0.25)}` }}>
          {ACTION_ICONS[action]}
        </Box>
      </Box>
      <DialogTitle id="ms-action-title" sx={{ pt: 2 }}>{titles[action]}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="ms-action-form" noValidate spacing={2.25} onSubmit={handleSubmit((v) => mutation.mutate(v))}>
          {action === 'change-plan' && (
            <>
              <Typography variant="body2" color="text.secondary">{t('billing.memberships.dialogs.changePlanText')}</Typography>
              <FormSelect
                name="plan_id"
                control={control}
                required
                label={t('billing.memberships.dialogs.newPlan')}
                options={plans.map((p) => ({ value: p.id, label: `${p.name} · ${formatCurrency(p.price, p.currency)} ${intervalLabel(t, p)}` }))}
              />
              <FormNumberField name="price" control={control} min={0} step={0.01} label={t('billing.memberships.assignDialog.priceOverride')} />
            </>
          )}
          {action === 'pause' && (
            <>
              <Typography variant="body2" color="text.secondary">{t('billing.memberships.dialogs.pauseText')}</Typography>
              <FormDatePicker name="resume_at" control={control} label={t('billing.memberships.dialogs.resumeAt')} disablePast />
              <FormTextField name="reason" control={control} label={t('billing.memberships.dialogs.reason')} />
            </>
          )}
          {action === 'resume' && <Typography variant="body2" color="text.secondary">{t('billing.memberships.dialogs.resumeText')}</Typography>}
          {action === 'cancel' && (
            <>
              <Controller
                name="immediately"
                control={control}
                render={({ field }) => (
                  <Grid container spacing={1.25} role="radiogroup" aria-label={t('billing.memberships.dialogs.cancelWhen')}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ChoiceTile
                        selected={!field.value}
                        disabled={m.cancel_at_period_end || !m.current_period_end}
                        onClick={() => field.onChange(false)}
                        icon={<EventBusyRoundedIcon />}
                        title={t('billing.memberships.dialogs.cancelAtEnd')}
                        description={m.current_period_end ? t('billing.memberships.dialogs.cancelAtEndHelp', { date: formatDate(m.current_period_end) }) : null}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ChoiceTile selected={field.value} onClick={() => field.onChange(true)} icon={<BoltRoundedIcon />} title={t('billing.memberships.dialogs.cancelNow')} description={t('billing.memberships.dialogs.cancelNowHelp')} />
                    </Grid>
                  </Grid>
                )}
              />
              <FormTextField name="reason" control={control} label={t('billing.memberships.dialogs.reason')} />
              <Alert severity="error" variant="outlined">{t('billing.memberships.dialogs.cancelConsequence')}</Alert>
            </>
          )}
          {action === 'renew' && (
            <>
              <Typography variant="body2" color="text.secondary">{t('billing.memberships.dialogs.renewText', { price: formatCurrency(m.price, m.currency) })}</Typography>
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
              {watch.payment_mode === 'manual' && (
                <FormSelect name="method" control={control} label={t('billing.memberships.assignDialog.method')} options={PAYMENT_METHODS.map((x) => ({ value: x, label: t(`billing.method.${x}`) }))} />
              )}
            </>
          )}
          {action === 'extend' && (
            <>
              <Typography variant="body2" color="text.secondary">{t('billing.memberships.dialogs.extendText')}</Typography>
              <FormNumberField name="days" control={control} required min={1} max={3650} step={1} label={t('billing.memberships.dialogs.days')} />
              {newEnd && <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('billing.memberships.dialogs.newEnd', { date: formatDate(newEnd) })}</Typography>}
              <FormTextField name="reason" control={control} label={t('billing.memberships.dialogs.reason')} />
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
        <Button type="submit" form="ms-action-form" variant="contained" color={destructive ? 'error' : 'primary'} disabled={mutation.isPending}>
          {mutation.isPending ? t('common.working') : t(`billing.memberships.action.${action}`)}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
