import { useRef, useState } from 'react'
import { Alert, Box, Button, Grid2 as Grid, Skeleton, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import EventRepeatRoundedIcon from '@mui/icons-material/EventRepeatRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, ListCard, PageHeader, RingProgress, SectionCard, StatusChip } from '../../../components'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { openInvoicePrint, playerBillingApi } from '../api'
import { INVOICE_STATUS, MEMBERSHIP_STATUS, PAYMENT_STATUS, intervalLabel } from '../constants'
import { methodLabel } from '../components/bits'
import PlanCard from '../components/PlanCard'
import CheckoutDialog from './CheckoutDialog'

const QK = ['player', 'billing', 'membership']

function CurrentPlanHero({ data, onCancel, onSeePlans }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatCurrency, formatDate, formatNumber } = useFormat()
  const m = data.current
  if (!m) {
    return (
      <SectionCard variant="hero" padding={{ xs: 3, md: 4 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }}>
          <Box sx={{ width: 64, height: 64, borderRadius: 4, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.primary, 0.14), color: 'primary.main', flexShrink: 0 }}>
            <WorkspacePremiumRoundedIcon sx={{ fontSize: 34 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h3" component="h2">{t('billing.player.noPlan')}</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>{t('billing.player.noPlanText')}</Typography>
          </Box>
          {data.available_plans?.length > 0 && (
            <Button variant="contained" size="large" endIcon={<ArrowDownwardRoundedIcon />} onClick={onSeePlans}>{t('billing.player.viewPlans')}</Button>
          )}
        </Stack>
      </SectionCard>
    )
  }
  const live = ['trial', 'active', 'past_due', 'paused'].includes(m.status)
  const periodLen = m.current_period_start && m.current_period_end ? Math.max(1, Math.round((new Date(m.current_period_end) - new Date(m.current_period_start)) / 86400000)) : 30
  const days = Math.max(0, m.days_remaining ?? 0)
  const endDate = m.current_period_end || m.ends_at
  const renews = m.auto_renew && !m.cancel_at_period_end && m.plan?.billing_interval !== 'one_time'
  const pendingInvoice = (data.invoices || []).find((i) => i.status === 'open' && i.membership_id === m.id)
  const brand = theme.fc.brand.primary

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 6,
        p: { xs: 3, md: 4 },
        border: `1px solid ${alpha(brand, 0.35)}`,
        background: `radial-gradient(90% 120% at 100% 0%, ${alpha(brand, 0.28)} 0%, transparent 55%), radial-gradient(70% 100% at 0% 100%, ${alpha(theme.fc.brand.secondary, 0.22)} 0%, transparent 60%), ${theme.fc.surface.paper}`,
        boxShadow: theme.fc.glow(brand, 0.2),
      }}
    >
      <Box aria-hidden sx={{ position: 'absolute', insetInlineEnd: -40, top: -40, width: 220, height: 220, borderRadius: '50%', border: `1px solid ${alpha(brand, 0.18)}` }} />
      <Box aria-hidden sx={{ position: 'absolute', insetInlineEnd: 10, top: 10, width: 120, height: 120, borderRadius: '50%', border: `1px solid ${alpha(brand, 0.12)}` }} />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} alignItems={{ md: 'center' }} sx={{ position: 'relative' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="eyebrow" color="primary.main">{t('billing.player.currentPlan')}</Typography>
            <StatusChip status={m.status} map={MEMBERSHIP_STATUS} />
          </Stack>
          <Typography variant="display2" component="h2" sx={{ mt: 1, wordBreak: 'break-word' }}>{m.plan?.name}</Typography>
          <Typography variant="h5" component="p" className="fc-num" sx={{ mt: 1, fontWeight: 700 }}>
            {formatCurrency(m.price, m.currency)}{' '}
            <Typography component="span" variant="body1" color="text.secondary" sx={{ fontWeight: 600 }}>{intervalLabel(t, m.plan)}</Typography>
          </Typography>
          {endDate && live && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2, color: 'text.secondary' }}>
              <EventRepeatRoundedIcon fontSize="small" />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {renews ? t('billing.player.renewsOn', { date: formatDate(endDate) }) : t('billing.player.endsOn', { date: formatDate(endDate) })}
              </Typography>
            </Stack>
          )}
          {m.status === 'trial' && m.trial_ends_at && <Typography variant="body2" sx={{ mt: 0.5, color: 'secondary.main', fontWeight: 600 }}>{t('billing.player.trialEnds', { date: formatDate(m.trial_ends_at) })}</Typography>}
          <Stack spacing={1} sx={{ mt: 2, maxWidth: 560 }}>
            {m.cancel_at_period_end && live && <Alert severity="warning" variant="outlined">{t('billing.player.cancelAtEndNotice', { date: formatDate(endDate) })}</Alert>}
            {m.status === 'past_due' && <Alert severity="error" variant="outlined"><b>{t('billing.player.pastDueNotice')}.</b> {t('billing.player.pastDueText')}</Alert>}
            {m.status === 'pending' && pendingInvoice && <Alert severity="info" variant="outlined"><b>{t('billing.player.pendingNotice')}.</b> {t('billing.player.pendingNoticeText', { number: pendingInvoice.number || '' })}</Alert>}
          </Stack>
          {data.can_self_cancel && !m.cancel_at_period_end && live && (
            <Button sx={{ mt: 2.5 }} color="inherit" variant="outlined" onClick={onCancel}>{t('billing.player.cancel')}</Button>
          )}
        </Box>
        {live && (
          <Stack alignItems="center" sx={{ flexShrink: 0 }}>
            <RingProgress
              size={172}
              thickness={13}
              value={Math.min(days, periodLen)}
              max={periodLen}
              color={days <= 7 ? theme.palette.warning.main : undefined}
              label={formatNumber(days)}
              caption={t('billing.player.daysRemaining')}
              aria-label={t('billing.player.daysRemaining')}
            />
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

/** Player › My membership. */
export default function PlayerMembershipPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const qc = useQueryClient()
  const confirm = useConfirm()
  const toast = useToast()
  const { formatCurrency, formatDate } = useFormat()
  const plansRef = useRef(null)
  const [tab, setTab] = useState('invoices')
  const [checkoutPlan, setCheckoutPlan] = useState(null)
  const query = useQuery({ queryKey: QK, queryFn: playerBillingApi.membership })

  const cancel = async () => {
    const end = query.data?.current?.current_period_end || query.data?.current?.ends_at
    const date = end ? formatDate(end) : ''
    const ok = await confirm({
      title: t('billing.player.cancelTitle'),
      description: t('billing.player.cancelText', { date }),
      consequence: t('billing.player.cancelConsequence', { date }),
      destructive: true,
      confirmText: t('billing.player.cancelConfirm'),
      cancelText: t('billing.player.keep'),
    })
    if (!ok) return
    try {
      await playerBillingApi.cancel()
      toast.success(t('billing.player.cancelled'))
      qc.invalidateQueries({ queryKey: QK })
    } catch (e) {
      toast.error(e)
    }
  }
  const print = (inv) => openInvoicePrint(inv.id, 'player').catch((e) => toast.error(e))

  if (query.isLoading) {
    return (
      <>
        <PageHeader title={t('billing.player.title')} subtitle={t('billing.player.subtitle')} />
        <Skeleton variant="rounded" height={260} sx={{ borderRadius: 6 }} />
        <Grid container spacing={2.5} sx={{ mt: 1 }}>{[0, 1, 2].map((i) => <Grid key={i} size={{ xs: 12, md: 4 }}><Skeleton variant="rounded" height={360} sx={{ borderRadius: 5 }} /></Grid>)}</Grid>
      </>
    )
  }
  if (query.isError) {
    return (
      <>
        <PageHeader title={t('billing.player.title')} />
        <ErrorState error={query.error} onRetry={query.refetch} />
      </>
    )
  }
  const data = query.data
  const current = data.current
  const plans = data.available_plans || []
  const live = current && ['trial', 'active', 'past_due', 'paused', 'pending'].includes(current.status)

  return (
    <>
      <PageHeader title={t('billing.player.title')} subtitle={t('billing.player.subtitle')} />
      <CurrentPlanHero data={data} onCancel={cancel} onSeePlans={() => plansRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

      <Box ref={plansRef} sx={{ mt: 5, scrollMarginTop: 80 }}>
        <Typography variant="h3" component="h2" sx={{ mb: 0.5 }}>{t('billing.player.availablePlans')}</Typography>
        {plans.length === 0 ? (
          <SectionCard sx={{ mt: 2 }}>
            <EmptyState compact icon={<WorkspacePremiumRoundedIcon />} title={t('billing.player.noPlans')} description={t('billing.player.noPlansText')} />
          </SectionCard>
        ) : (
          <Grid container spacing={2.5} sx={{ mt: 2 }}>
            {plans.map((p, i) => {
              const isCurrent = live && current.plan_id === p.id
              const featured = !live && plans.length >= 3 && i === Math.floor(plans.length / 2)
              return (
                <Grid key={p.id} size={{ xs: 12, sm: 6, lg: plans.length >= 4 ? 3 : 4 }}>
                  <PlanCard
                    plan={p}
                    highlighted={isCurrent || featured}
                    ribbon={isCurrent ? t('billing.player.currentBadge') : featured ? t('billing.player.popular') : null}
                    footer={
                      <Button fullWidth size="large" variant={isCurrent || featured ? 'contained' : 'outlined'} color={isCurrent || featured ? 'primary' : 'inherit'} disabled={isCurrent} onClick={() => setCheckoutPlan(p)}>
                        {isCurrent ? t('billing.player.currentBadge') : t('billing.player.choosePlan')}
                      </Button>
                    }
                  />
                </Grid>
              )
            })}
          </Grid>
        )}
      </Box>

      <SectionCard sx={{ mt: 5 }} flush>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: `1px solid ${theme.fc.border}` }} variant="scrollable" allowScrollButtonsMobile>
          <Tab value="invoices" icon={<ReceiptLongRoundedIcon fontSize="small" />} iconPosition="start" label={t('billing.player.receipts')} />
          <Tab value="payments" icon={<PaymentsRoundedIcon fontSize="small" />} iconPosition="start" label={t('billing.player.paymentsTitle')} />
          <Tab value="history" icon={<HistoryRoundedIcon fontSize="small" />} iconPosition="start" label={t('billing.player.history')} />
        </Tabs>
        <Box sx={{ p: { xs: 1, md: 1.5 } }}>
          {tab === 'invoices' && (
            <ListCard
              sx={{ border: 'none', bgcolor: 'transparent' }}
              items={(data.invoices || []).map((inv) => ({
                id: inv.id,
                primary: <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}><span className="fc-num">{inv.number || t('billing.invoices.draftNumber')}</span><StatusChip status={inv.status} map={INVOICE_STATUS} /></Box>,
                secondary: `${formatDate(inv.issue_date)}${inv.balance > 0 && inv.status === 'open' ? ` · ${t('billing.common.balance')}: ${formatCurrency(inv.balance, inv.currency)}` : ''}`,
                trailing: (
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{formatCurrency(inv.total, inv.currency)}</Typography>
                    <PrintRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} aria-label={t('billing.common.viewInvoice')} />
                  </Stack>
                ),
                onClick: () => print(inv),
              }))}
              empty={<EmptyState compact icon={<ReceiptLongRoundedIcon />} title={t('billing.player.noInvoices')} />}
            />
          )}
          {tab === 'payments' && (
            <ListCard
              sx={{ border: 'none', bgcolor: 'transparent' }}
              items={(data.payments || []).map((p) => ({
                id: p.id,
                leading: <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.success.main, 0.12), color: 'success.main' }}><PaymentsRoundedIcon fontSize="small" /></Box>,
                primary: <span className="fc-num">{formatCurrency(p.amount, p.currency)}</span>,
                secondary: `${methodLabel(t, p.method)} · ${formatDate(p.paid_at || p.created_at)}${p.invoice?.number ? ` · ${p.invoice.number}` : ''}`,
                trailing: <StatusChip status={p.status} map={PAYMENT_STATUS} />,
              }))}
              empty={<EmptyState compact icon={<PaymentsRoundedIcon />} title={t('billing.player.noPayments')} />}
            />
          )}
          {tab === 'history' && (
            <ListCard
              sx={{ border: 'none', bgcolor: 'transparent' }}
              items={(data.history || []).map((h) => ({
                id: h.id,
                primary: <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}><span>{h.plan?.name}</span><StatusChip status={h.status} map={MEMBERSHIP_STATUS} /></Box>,
                secondary: `${formatDate(h.starts_at)} – ${formatDate(h.cancelled_at || h.ends_at || h.current_period_end)}`,
                trailing: <Typography variant="body2" className="fc-num" color="text.secondary">{formatCurrency(h.price, h.currency)}</Typography>,
              }))}
              empty={<EmptyState compact icon={<HistoryRoundedIcon />} title={t('billing.player.noHistory')} />}
            />
          )}
        </Box>
      </SectionCard>

      <CheckoutDialog
        open={Boolean(checkoutPlan)}
        plan={checkoutPlan}
        onClose={() => setCheckoutPlan(null)}
        onDone={() => qc.invalidateQueries({ queryKey: QK })}
      />
    </>
  )
}
