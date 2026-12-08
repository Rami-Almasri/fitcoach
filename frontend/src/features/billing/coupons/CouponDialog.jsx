import { useEffect } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Stack, Typography, alpha, useMediaQuery, useTheme } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import PercentRoundedIcon from '@mui/icons-material/PercentRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormDatePicker, FormMultiSelect, FormNumberField, FormSwitch, FormTextField, FormTranslatableField, useServerErrors } from '../../../components/form'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { couponsApi, plansApi } from '../api'
import { ChoiceTile } from '../memberships/AssignMembershipDialog'

const dateOnly = (iso) => (iso ? String(iso).slice(0, 10) : null)

function defaultsFor(c, currency) {
  if (!c?.id) {
    return { code: '', description: { en: '', ar: '' }, type: 'percent', value: 10, currency: currency || '', starts_at: null, expires_at: null, usage_limit: null, per_user_limit: 1, applicable_plan_ids: [], is_active: true }
  }
  const d = c.translations?.description
  return {
    code: c.code,
    description: { en: d?.en ?? '', ar: d?.ar ?? '' },
    type: c.type,
    value: c.value,
    currency: c.currency || currency || '',
    starts_at: dateOnly(c.starts_at),
    expires_at: dateOnly(c.expires_at),
    usage_limit: c.usage_limit,
    per_user_limit: c.per_user_limit,
    applicable_plan_ids: c.applicable_plan_ids || [],
    is_active: Boolean(c.is_active),
  }
}

/** Ticket-style coupon preview. */
export function CouponTicket({ code, label, sub, muted }) {
  const theme = useTheme()
  const brand = theme.fc.brand.primary
  const notch = { content: '""', position: 'absolute', top: '50%', width: 22, height: 22, borderRadius: '50%', bgcolor: 'background.paper', transform: 'translateY(-50%)' }
  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'stretch',
        borderRadius: 3,
        overflow: 'hidden',
        background: muted ? alpha(theme.palette.text.primary, 0.06) : theme.fc.gradients.primary,
        color: muted ? 'text.secondary' : theme.fc.brand.primaryContrast,
        boxShadow: muted ? 'none' : theme.fc.glow(brand, 0.3),
        '&::before': { ...notch, insetInlineStart: -11 },
        '&::after': { ...notch, insetInlineEnd: -11 },
      }}
    >
      <Box sx={{ flex: 1, px: 3, py: 2, minWidth: 0 }}>
        <Typography variant="stat" component="p" sx={{ fontSize: '1.75rem', lineHeight: 1.1 }}>{label}</Typography>
        {sub && <Typography variant="caption" sx={{ opacity: 0.85, fontWeight: 600 }}>{sub}</Typography>}
      </Box>
      <Box sx={{ borderInlineStart: '2px dashed currentColor', opacity: 0.9, display: 'grid', placeItems: 'center', px: 2.5 }}>
        <Typography dir="ltr" sx={{ fontFamily: 'monospace', fontWeight: 800, letterSpacing: '0.12em', fontSize: '1rem', wordBreak: 'break-all' }}>{code || 'CODE'}</Typography>
      </Box>
    </Box>
  )
}

/**
 * Create / edit a coupon.
 * @param {{ open: boolean, coupon: object|null, onClose: () => void, onSaved: () => void }} props
 */
export default function CouponDialog({ open, coupon, onClose, onSaved }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const toast = useToast()
  const { user } = useAuth()
  const { formatCurrency, formatDate } = useFormat()
  const editing = Boolean(coupon?.id)
  const { control, handleSubmit, reset, setError } = useForm({ defaultValues: defaultsFor(coupon, user?.gym?.currency) })
  const onServerError = useServerErrors(setError)
  const plansQuery = useQuery({ queryKey: ['admin', 'billing', 'plans', 'options'], queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order' }), enabled: open })
  const v = useWatch({ control })

  useEffect(() => {
    if (open) reset(defaultsFor(coupon, user?.gym?.currency))
  }, [open, coupon, user, reset])

  const mutation = useMutation({
    mutationFn: (vals) => {
      const payload = {
        ...vals,
        code: vals.code.trim().toUpperCase(),
        currency: vals.type === 'fixed' && vals.currency ? vals.currency.toUpperCase() : null,
        starts_at: vals.starts_at || null,
        expires_at: vals.expires_at || null,
        usage_limit: vals.usage_limit || null,
        per_user_limit: vals.per_user_limit || null,
        description: (vals.description?.en || vals.description?.ar) ? vals.description : null,
      }
      return editing ? couponsApi.update(coupon.id, payload) : couponsApi.create(payload)
    },
    onSuccess: () => {
      toast.success(editing ? t('billing.coupons.saved') : t('billing.coupons.created'))
      onSaved?.()
    },
    onError: onServerError,
  })

  const cur = (v.currency || user?.gym?.currency || 'USD').toUpperCase()
  const valueLabel = v.type === 'percent' ? `${Number(v.value) || 0}%` : formatCurrency(Number(v.value) || 0, cur)
  const sub = [v.expires_at ? `${t('billing.coupons.expires')} ${formatDate(v.expires_at)}` : t('billing.coupons.noExpiry'), v.usage_limit ? `${v.usage_limit} × ` : null].filter(Boolean).join(' · ')

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth aria-labelledby="coupon-title">
      <DialogTitle id="coupon-title" sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ flex: 1 }}>{editing ? t('billing.coupons.edit') : t('billing.coupons.new')}</Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Box sx={{ mb: 3, px: 1 }}>
          <CouponTicket code={(v.code || '').toUpperCase()} label={t('billing.coupons.off', { value: valueLabel })} sub={sub} muted={!v.is_active} />
        </Box>
        <Stack component="form" id="coupon-form" noValidate spacing={3} onSubmit={handleSubmit((vals) => mutation.mutate(vals))}>
          <Box>
            <Typography variant="h6" component="h3">{t('billing.coupons.sections.code')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{t('billing.coupons.sections.codeText')}</Typography>
            <Stack spacing={2}>
              <FormTextField
                name="code"
                control={control}
                required
                label={t('billing.coupons.code')}
                helperText={t('billing.coupons.codeHelp')}
                rules={{ pattern: { value: /^[A-Za-z0-9_-]+$/, message: t('billing.coupons.codeHelp') } }}
                slotProps={{ htmlInput: { maxLength: 40, dir: 'ltr', style: { textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: '0.08em' } } }}
              />
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Grid container spacing={1.25} role="radiogroup" aria-label={t('billing.coupons.type')}>
                    <Grid size={6}><ChoiceTile selected={field.value === 'percent'} onClick={() => field.onChange('percent')} icon={<PercentRoundedIcon />} title={t('billing.coupons.percent')} /></Grid>
                    <Grid size={6}><ChoiceTile selected={field.value === 'fixed'} onClick={() => field.onChange('fixed')} icon={<PaymentsRoundedIcon />} title={t('billing.coupons.fixed')} /></Grid>
                  </Grid>
                )}
              />
              <Grid container spacing={2}>
                <Grid size={{ xs: v.type === 'fixed' ? 8 : 12 }}>
                  <FormNumberField name="value" control={control} required min={0.01} max={v.type === 'percent' ? 100 : undefined} step={0.01} unit={v.type === 'percent' ? '%' : cur} label={t('billing.coupons.value')} />
                </Grid>
                {v.type === 'fixed' && (
                  <Grid size={4}>
                    <FormTextField name="currency" control={control} label={t('billing.common.currency')} slotProps={{ htmlInput: { maxLength: 3, dir: 'ltr', style: { textTransform: 'uppercase' } } }} />
                  </Grid>
                )}
              </Grid>
              <FormMultiSelect name="applicable_plan_ids" control={control} label={t('billing.coupons.plans')} helperText={t('billing.coupons.plansHelp')} options={(plansQuery.data?.data || []).map((p) => ({ value: p.id, label: p.name }))} />
            </Stack>
          </Box>
          <Box>
            <Typography variant="h6" component="h3">{t('billing.coupons.sections.limits')}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{t('billing.coupons.sections.limitsText')}</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}><FormDatePicker name="starts_at" control={control} label={t('billing.coupons.starts')} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><FormDatePicker name="expires_at" control={control} label={t('billing.coupons.expires')} minDate={v.starts_at || undefined} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><FormNumberField name="usage_limit" control={control} min={1} step={1} label={t('billing.coupons.usageLimit')} helperText={t('billing.coupons.usageLimitHelp')} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><FormNumberField name="per_user_limit" control={control} min={1} step={1} label={t('billing.coupons.perUser')} /></Grid>
              <Grid size={12}><FormTranslatableField name="description" control={control} label={t('billing.coupons.description')} requiredLocales={[]} /></Grid>
              <Grid size={12}><FormSwitch name="is_active" control={control} label={t('billing.coupons.active')} /></Grid>
            </Grid>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>{t('common.cancel')}</Button>
        <Button type="submit" form="coupon-form" variant="contained" disabled={mutation.isPending}>{mutation.isPending ? t('common.saving') : t('common.save')}</Button>
      </DialogActions>
    </Dialog>
  )
}
