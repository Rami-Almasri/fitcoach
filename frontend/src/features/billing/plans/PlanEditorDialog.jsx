import { useEffect, useMemo } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  FormMultiSelect, FormNumberField, FormRepeater, FormSelect, FormSwitch, FormTextField, FormTranslatableField, useServerErrors,
} from '../../../components/form'
import { useAuth } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import { plansApi } from '../api'
import { INTERVALS, moduleLabel } from '../constants'
import PlanCard from '../components/PlanCard'

const tr = (v) => (v && typeof v === 'object' ? { en: v.en ?? '', ar: v.ar ?? '' } : { en: v ?? '', ar: '' })

function defaultsFor(plan, currency) {
  if (!plan?.id) {
    return {
      name: { en: '', ar: '' }, description: { en: '', ar: '' }, price: null, currency: currency || '', billing_interval: 'month', interval_count: 1,
      duration_days: null, trial_days: 0, features: [{ en: '', ar: '' }], included_modules: [], max_sessions: null, is_public: true, is_active: true,
      self_cancel_allowed: true, provider_price_id: '',
    }
  }
  const tx = plan.translations || {}
  return {
    name: tr(tx.name ?? plan.name),
    description: tr(tx.description ?? plan.description),
    price: plan.price,
    currency: plan.currency || currency || '',
    billing_interval: plan.billing_interval,
    interval_count: plan.interval_count || 1,
    duration_days: plan.duration_days,
    trial_days: plan.trial_days || 0,
    features: (tx.features ?? plan.features ?? []).map(tr),
    included_modules: plan.included_modules || [],
    max_sessions: plan.max_sessions,
    is_public: Boolean(plan.is_public),
    is_active: Boolean(plan.is_active),
    self_cancel_allowed: Boolean(plan.self_cancel_allowed),
    provider_price_id: plan.provider_price_id || '',
  }
}

function SectionTitle({ title, text }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="h6" component="h3">{title}</Typography>
      {text && <Typography variant="body2" color="text.secondary">{text}</Typography>}
    </Box>
  )
}

/**
 * Create / edit a membership plan, with a live pricing-card preview.
 * @param {{ open: boolean, plan: object|null, onClose: () => void, onSaved: (plan) => void }} props
 */
export default function PlanEditorDialog({ open, plan, onClose, onSaved }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'))
  const toast = useToast()
  const { user } = useAuth()
  const gymCurrency = user?.gym?.currency
  const editing = Boolean(plan?.id)
  const { control, handleSubmit, reset, setError, setValue } = useForm({ defaultValues: defaultsFor(plan, gymCurrency) })
  const onServerError = useServerErrors(setError)

  useEffect(() => {
    if (open) reset(defaultsFor(plan, gymCurrency))
  }, [open, plan, gymCurrency, reset])

  const values = useWatch({ control })
  const lang = i18n.language?.startsWith('ar') ? 'ar' : 'en'
  const pick = (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : v || '')
  const preview = useMemo(
    () => ({
      ...values,
      name: pick(values.name) || t('billing.plans.fields.name'),
      description: pick(values.description),
      features: (values.features || []).map(pick).filter(Boolean),
      price: values.price ?? 0,
      currency: (values.currency || gymCurrency || 'USD').toUpperCase(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values, lang, gymCurrency],
  )
  const recurring = values.billing_interval !== 'one_time'

  const moduleOptions = Object.keys(user?.features || {}).map((k) => ({ value: k, label: moduleLabel(t, k) }))
  const intervalOptions = INTERVALS.filter((i) => i !== 'one_time').map((i) => ({ value: i, label: t(`billing.interval.unit.${i}`) }))

  const mutation = useMutation({
    mutationFn: ({ __recurring, ...v }) => {
      const payload = {
        ...v,
        currency: v.currency ? v.currency.toUpperCase() : null,
        features: (v.features || []).filter((f) => (f?.en || '').trim() || (f?.ar || '').trim()),
        duration_days: v.duration_days || null,
        max_sessions: v.max_sessions || null,
        provider_price_id: v.provider_price_id || null,
        interval_count: v.billing_interval === 'one_time' ? 1 : v.interval_count || 1,
      }
      return editing ? plansApi.update(plan.id, payload) : plansApi.create(payload)
    },
    onSuccess: (saved) => {
      toast.success(editing ? t('billing.plans.savedMsg') : t('billing.plans.createdMsg'))
      onSaved?.(saved)
    },
    onError: onServerError,
  })

  return (
    <Dialog open={open} onClose={mutation.isPending ? undefined : onClose} fullScreen={fullScreen} maxWidth="lg" fullWidth aria-labelledby="plan-editor-title">
      <DialogTitle id="plan-editor-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1 }}>{editing ? t('billing.plans.edit') : t('billing.plans.new')}</Box>
        <IconButton onClick={onClose} aria-label={t('common.close')} disabled={mutation.isPending}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <Grid container component="form" id="plan-editor-form" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))}>
          <Grid size={{ xs: 12, md: 7 }} sx={{ p: { xs: 2, md: 3 } }}>
            <Stack spacing={4}>
              <Box>
                <SectionTitle title={t('billing.plans.sections.basics')} text={t('billing.plans.sections.basicsText')} />
                <Stack spacing={2}>
                  <FormTranslatableField name="name" control={control} label={t('billing.plans.fields.name')} />
                  <FormTranslatableField name="description" control={control} label={t('billing.plans.fields.description')} multiline rows={2} requiredLocales={[]} />
                </Stack>
              </Box>

              <Box>
                <SectionTitle title={t('billing.plans.sections.pricing')} text={t('billing.plans.sections.pricingText')} />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 8 }}>
                    <FormNumberField name="price" control={control} label={t('billing.plans.fields.price')} required min={0} step={0.01} />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <FormTextField name="currency" control={control} label={t('billing.plans.fields.currency')} rules={{ pattern: { value: /^[A-Za-z]{3}$/, message: 'ISO 4217' } }} slotProps={{ htmlInput: { maxLength: 3, style: { textTransform: 'uppercase' }, dir: 'ltr' } }} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Box sx={{ p: 1.5, borderRadius: 3, border: 1, borderColor: 'divider' }}>
                      <FormSwitch
                        name="__recurring"
                        control={control}
                        label={t('billing.plans.recurring')}
                        description={recurring ? intervalOptions.find((o) => o.value === values.billing_interval)?.label : t('billing.plans.oneOff')}
                      />
                    </Box>
                  </Grid>
                  {recurring ? (
                    <>
                      <Grid size={{ xs: 6 }}>
                        <FormNumberField name="interval_count" control={control} label={t('billing.plans.fields.intervalCount')} min={1} max={36} step={1} />
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                        <FormSelect name="billing_interval" control={control} label={t('billing.plans.fields.interval')} options={intervalOptions} />
                      </Grid>
                    </>
                  ) : (
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormNumberField name="duration_days" control={control} label={t('billing.plans.fields.durationDays')} helperText={t('billing.plans.fields.durationHelp')} min={1} max={3650} step={1} />
                    </Grid>
                  )}
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormNumberField name="trial_days" control={control} label={t('billing.plans.fields.trialDays')} min={0} max={365} step={1} />
                  </Grid>
                </Grid>
              </Box>

              <Box>
                <SectionTitle title={t('billing.plans.sections.features')} text={t('billing.plans.sections.featuresText')} />
                <FormRepeater
                  name="features"
                  control={control}
                  max={30}
                  defaultItem={{ en: '', ar: '' }}
                  addLabel={t('billing.plans.fields.addFeature')}
                  renderItem={({ name }) => <FormTranslatableField name={name} control={control} size="small" requiredLocales={[]} />}
                />
              </Box>

              <Box>
                <SectionTitle title={t('billing.plans.sections.access')} text={t('billing.plans.sections.accessText')} />
                <Stack spacing={2}>
                  <FormMultiSelect name="included_modules" control={control} label={t('billing.plans.fields.modules')} options={moduleOptions} helperText={t('billing.plans.fields.modulesHelp')} />
                  <FormNumberField name="max_sessions" control={control} label={t('billing.plans.fields.maxSessions')} helperText={t('billing.plans.fields.maxSessionsHelp')} min={1} max={10000} step={1} />
                </Stack>
              </Box>

              <Box>
                <SectionTitle title={t('billing.plans.sections.visibility')} text={t('billing.plans.sections.visibilityText')} />
                <Stack spacing={1.5}>
                  <FormSwitch name="is_active" control={control} label={t('billing.plans.fields.isActive')} description={t('billing.plans.fields.isActiveHelp')} />
                  <FormSwitch name="is_public" control={control} label={t('billing.plans.fields.isPublic')} description={t('billing.plans.fields.isPublicHelp')} />
                  <FormSwitch name="self_cancel_allowed" control={control} label={t('billing.plans.fields.selfCancel')} description={t('billing.plans.fields.selfCancelHelp')} />
                  <FormTextField name="provider_price_id" control={control} label={t('billing.plans.fields.providerPriceId')} helperText={t('billing.plans.fields.providerPriceHelp')} slotProps={{ htmlInput: { dir: 'ltr' } }} />
                </Stack>
              </Box>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }} sx={{ p: { xs: 2, md: 3 }, bgcolor: theme.fc.surface.sunken, borderInlineStart: { md: `1px solid ${theme.fc.border}` } }}>
            <Box sx={{ position: { md: 'sticky' }, top: 0 }}>
              <Typography variant="eyebrow" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                {t('billing.plans.preview')}
              </Typography>
              <PlanCard plan={preview} highlighted maxModules={6} dimmed={!values.is_active} />
            </Box>
          </Grid>
        </Grid>
        <RecurringSync control={control} setValue={setValue} />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={mutation.isPending}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" form="plan-editor-form" variant="contained" disabled={mutation.isPending}>
          {mutation.isPending ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

/**
 * Keeps the UI-only `__recurring` switch and `billing_interval` in sync:
 * the API derives `is_recurring` from the interval (`one_time` = not recurring).
 */
function RecurringSync({ control, setValue }) {
  const interval = useWatch({ control, name: 'billing_interval' })
  const recurring = useWatch({ control, name: '__recurring' })
  useEffect(() => {
    setValue('__recurring', interval !== 'one_time')
  }, [interval, setValue])
  useEffect(() => {
    if (recurring === undefined) return
    if (recurring === false && interval !== 'one_time') setValue('billing_interval', 'one_time', { shouldDirty: true })
    if (recurring === true && interval === 'one_time') setValue('billing_interval', 'month', { shouldDirty: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recurring])
  return null
}
