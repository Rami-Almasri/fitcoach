import { useState } from 'react'
import { Alert, Box, Button, Grid2 as Grid, IconButton, Link, Menu, MenuItem, ListItemIcon, ListItemText, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DetailSkeleton, EmptyState, ErrorState, KeyValueList, ListCard, PageHeader, RingProgress, SectionCard, StatusChip, Timeline, UserAvatar, flipInRtl } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { membershipsApi } from '../api'
import { INVOICE_STATUS, MEMBERSHIP_STATUS, PAYMENT_STATUS, intervalLabel } from '../constants'
import { methodLabel } from '../components/bits'
import MembershipActionDialog, { ACTION_ICONS, availableActions } from './MembershipActionDialog'
import { MS_QK } from './MembershipsPage'
import PaymentDetailDrawer from '../payments/PaymentDetailDrawer'

const EVENT_COLOR = { active: 'success', trial: 'secondary', paused: 'warning', past_due: 'error', cancelled: 'error', expired: 'info', pending: 'info' }
const PRIMARY_ACTIONS = 2

/** Admin › Membership detail: hero, lifecycle actions, history, invoices and payments. */
export default function MembershipDetailPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { formatCurrency, formatDate, formatDateTime, formatNumber } = useFormat()
  const canManage = useCan('memberships.manage')
  const [action, setAction] = useState(null)
  const [menu, setMenu] = useState(null)
  const [paymentId, setPaymentId] = useState(null)
  const query = useQuery({ queryKey: [...MS_QK, id], queryFn: () => membershipsApi.get(id) })

  if (query.isLoading) return <DetailSkeleton />
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} title={query.error?.status === 404 ? t('billing.memberships.notFound') : undefined} />
  const m = query.data
  const live = ['trial', 'active', 'past_due', 'paused'].includes(m.status)
  const actions = canManage ? availableActions(m) : []
  const primary = actions.filter((a) => a !== 'cancel').slice(0, PRIMARY_ACTIONS)
  const overflow = actions.filter((a) => !primary.includes(a))
  const periodLen = m.current_period_start && m.current_period_end ? Math.max(1, Math.round((new Date(m.current_period_end) - new Date(m.current_period_start)) / 86400000)) : null
  const days = m.days_remaining ?? null
  const ringColor = !live ? theme.palette.text.disabled : days !== null && days <= 7 ? theme.palette.warning.main : undefined

  const eventItems = (m.events || []).map((e) => ({
    id: e.id,
    title: t(`billing.memberships.event.${e.type}`, { defaultValue: String(e.type).replace(/_/g, ' ') }),
    color: EVENT_COLOR[e.to_status] || 'primary',
    time: formatDateTime(e.created_at),
    content: (
      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
        {e.from_status && e.to_status && e.from_status !== e.to_status && (
          <>
            <StatusChip status={e.from_status} map={MEMBERSHIP_STATUS} dot={false} />
            <ArrowForwardRoundedIcon sx={{ fontSize: 14, color: 'text.secondary', ...flipInRtl }} />
            <StatusChip status={e.to_status} map={MEMBERSHIP_STATUS} dot={false} />
          </>
        )}
        <Typography variant="caption" color="text.secondary">
          {e.user ? t('billing.memberships.by', { name: e.user.name }) : t('billing.memberships.system')}
          {e.meta?.reason ? ` · ${e.meta.reason}` : ''}
          {e.meta?.days ? ` · +${t('billing.common.days', { count: e.meta.days })}` : ''}
        </Typography>
      </Stack>
    ),
  }))

  return (
    <>
      <PageHeader
        title={m.player?.name || t('billing.memberships.detailTitle')}
        documentTitle={`${t('billing.memberships.detailTitle')} · ${m.player?.name || m.id}`}
        actions={
          actions.length > 0 && (
            <>
              {primary.map((a) => (
                <Button key={a} variant={a === primary[0] ? 'contained' : 'outlined'} color={a === primary[0] ? 'primary' : 'inherit'} startIcon={ACTION_ICONS[a]} onClick={() => setAction(a)}>
                  {t(`billing.memberships.action.${a}`)}
                </Button>
              ))}
              {overflow.length > 0 && (
                <>
                  <Tooltip title={t('common.more')}>
                    <IconButton onClick={(e) => setMenu(e.currentTarget)} aria-label={t('common.more')} sx={{ border: 1, borderColor: 'divider' }}>
                      <MoreHorizRoundedIcon />
                    </IconButton>
                  </Tooltip>
                  <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                    {overflow.map((a) => (
                      <MenuItem key={a} onClick={() => (setMenu(null), setAction(a))} sx={a === 'cancel' ? { color: 'error.main' } : undefined}>
                        <ListItemIcon sx={{ color: 'inherit', '& svg': { fontSize: 20 } }}>{ACTION_ICONS[a]}</ListItemIcon>
                        <ListItemText>{t(`billing.memberships.action.${a}`)}</ListItemText>
                      </MenuItem>
                    ))}
                  </Menu>
                </>
              )}
            </>
          )
        }
      />

      <SectionCard variant="hero" padding={{ xs: 2.5, md: 3.5 }} sx={{ mb: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <UserAvatar user={m.player} size={48} />
              <Box sx={{ minWidth: 0 }}>
                <Link component={RouterLink} to={`/admin/players/${m.player?.id}`} underline="hover" color="text.primary" sx={{ fontWeight: 700 }}>
                  {m.player?.name}
                </Link>
                <Typography variant="body2" color="text.secondary" noWrap>{m.player?.email}</Typography>
              </Box>
            </Stack>
            <Typography variant="eyebrow" color="primary.main" sx={{ display: 'block', mt: 2.5 }}>{t('billing.common.plan')}</Typography>
            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
              <Typography variant="display2" component="p" sx={{ fontSize: { xs: '1.75rem', md: '2.25rem' } }}>{m.plan?.name || '—'}</Typography>
              <StatusChip status={m.status} map={MEMBERSHIP_STATUS} size="medium" />
            </Stack>
            <Typography variant="h5" component="p" className="fc-num" sx={{ mt: 1, fontWeight: 700 }}>
              {formatCurrency(m.price, m.currency)}{' '}
              <Typography component="span" variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{intervalLabel(t, m.plan)}</Typography>
            </Typography>
            <Stack spacing={1} sx={{ mt: 2 }}>
              {m.cancel_at_period_end && live && <Alert severity="warning" variant="outlined">{t('billing.memberships.cancelsAtEnd')} · {formatDate(m.current_period_end)}</Alert>}
              {m.status === 'paused' && <Alert severity="info" variant="outlined">{t('billing.memberships.pausedSince')} {formatDate(m.paused_at)}{m.resume_at ? ` · ${t('billing.memberships.resumesAt')} ${formatDate(m.resume_at)}` : ''}</Alert>}
              {m.status === 'past_due' && <Alert severity="error" variant="outlined">{t('billing.memberships.pastDueSince')} {formatDate(m.past_due_at)}</Alert>}
            </Stack>
          </Box>
          <Stack alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
            <RingProgress
              size={156}
              thickness={12}
              value={live && periodLen && days !== null ? Math.max(0, Math.min(periodLen, days)) : 0}
              max={periodLen || 1}
              color={ringColor}
              label={live && days !== null ? formatNumber(Math.max(0, days)) : '—'}
              caption={t('billing.memberships.daysLeft')}
              aria-label={t('billing.memberships.daysLeft')}
            />
            {m.current_period_end && (
              <Typography variant="caption" color="text.secondary" className="fc-num">
                {formatDate(m.current_period_start)} – {formatDate(m.current_period_end)}
              </Typography>
            )}
          </Stack>
        </Stack>
      </SectionCard>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2.5}>
            <ListCard
              title={t('billing.common.invoices')}
              items={(m.invoices || []).map((inv) => ({
                id: inv.id,
                leading: <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.text.primary, 0.06) }}><ReceiptLongRoundedIcon fontSize="small" /></Box>,
                primary: <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}><span className="fc-num">{inv.number || t('billing.invoices.draftNumber')}</span><StatusChip status={inv.status} map={INVOICE_STATUS} /></Box>,
                secondary: `${formatDate(inv.issue_date)}${inv.balance > 0 ? ` · ${t('billing.common.balance')}: ${formatCurrency(inv.balance, inv.currency)}` : ''}`,
                trailing: <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{formatCurrency(inv.total, inv.currency)}</Typography>,
                onClick: () => navigate(`/admin/invoices/${inv.id}`),
              }))}
              empty={<EmptyState compact icon={<ReceiptLongRoundedIcon />} title={t('billing.player.noInvoices')} />}
            />
            <ListCard
              title={t('billing.common.payments')}
              items={(m.payments || []).map((p) => ({
                id: p.id,
                leading: <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.success.main, 0.12), color: 'success.main' }}><PaymentsRoundedIcon fontSize="small" /></Box>,
                primary: <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}><span className="fc-num">{formatCurrency(p.amount, p.currency)}</span><StatusChip status={p.status} map={PAYMENT_STATUS} /></Box>,
                secondary: `${methodLabel(t, p.method)} · ${formatDate(p.paid_at || p.created_at)}${p.invoice?.number ? ` · ${p.invoice.number}` : ''}`,
                onClick: () => setPaymentId(p.id),
              }))}
              empty={<EmptyState compact icon={<PaymentsRoundedIcon />} title={t('billing.player.noPayments')} />}
            />
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2.5}>
            <SectionCard title={t('billing.memberships.overview')}>
              <KeyValueList
                dense
                items={[
                  { label: t('billing.memberships.started'), value: formatDate(m.starts_at) },
                  { label: t('billing.memberships.currentPeriod'), value: m.current_period_start ? `${formatDate(m.current_period_start)} – ${formatDate(m.current_period_end)}` : null },
                  { label: t('billing.memberships.trialEnds'), value: m.trial_ends_at ? formatDate(m.trial_ends_at) : null, hidden: !m.trial_ends_at },
                  { label: t('billing.memberships.autoRenew'), value: m.auto_renew ? t('common.yes') : t('common.no') },
                  { label: t('billing.memberships.cancelledAt'), value: m.cancelled_at ? formatDate(m.cancelled_at) : null, hidden: !m.cancelled_at },
                  { label: t('billing.common.reason'), value: m.cancellation_reason, hidden: !m.cancellation_reason },
                  { label: t('billing.common.coupon'), value: m.coupon?.code, hidden: !m.coupon },
                  { label: t('billing.common.provider'), value: t(`billing.provider.${m.provider}`, { defaultValue: m.provider }) },
                  { label: t('billing.common.notes'), value: m.notes, hidden: !m.notes },
                ]}
              />
            </SectionCard>
            <SectionCard title={t('billing.memberships.timeline')} icon={<HistoryRoundedIcon fontSize="small" />}>
              {eventItems.length ? <Timeline dense items={eventItems} /> : <EmptyState compact title={t('billing.memberships.noEvents')} />}
            </SectionCard>
          </Stack>
        </Grid>
      </Grid>

      <MembershipActionDialog
        open={Boolean(action)}
        action={action}
        membership={m}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null)
          qc.invalidateQueries({ queryKey: MS_QK })
        }}
      />
      <PaymentDetailDrawer id={paymentId} onClose={() => setPaymentId(null)} onChanged={() => qc.invalidateQueries({ queryKey: MS_QK })} />
    </>
  )
}
