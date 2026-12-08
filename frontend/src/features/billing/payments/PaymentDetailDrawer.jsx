import { useState } from 'react'
import { Box, Button, Divider, Drawer, IconButton, LinearProgress, Link, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ErrorState, KeyValueList, StatusChip, UserAvatar } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { paymentsApi } from '../api'
import { PAYMENT_STATUS } from '../constants'
import { methodLabel, providerLabel } from '../components/bits'
import RefundDialog from './RefundDialog'

export const PAY_QK = ['admin', 'billing', 'payments']

/**
 * Side drawer with a payment's details, refunds and the refund action.
 * @param {{ id: number|null, onClose: () => void, onChanged?: () => void }} props
 */
export default function PaymentDetailDrawer({ id, onClose, onChanged }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const qc = useQueryClient()
  const { formatCurrency, formatDateTime } = useFormat()
  const canRefund = useCan('payments.refund')
  const [refundOpen, setRefundOpen] = useState(false)
  const query = useQuery({ queryKey: [...PAY_QK, 'detail', id], queryFn: () => paymentsApi.get(id), enabled: Boolean(id) })
  const p = query.data

  return (
    <Drawer anchor="right" open={Boolean(id)} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 440 }, bgcolor: 'background.default' } } }}>
      <Stack direction="row" alignItems="center" sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${theme.fc.border}` }}>
        <Typography variant="h5" component="h2" sx={{ flex: 1 }}>{t('billing.payments.detail')}{p ? ` #${p.id}` : ''}</Typography>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </Stack>
      <Box sx={{ p: 2.5, overflowY: 'auto', flex: 1 }}>
        {query.isLoading && (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={140} />
            <Skeleton variant="rounded" height={240} />
          </Stack>
        )}
        {query.isError && <ErrorState compact error={query.error} onRetry={query.refetch} />}
        {p && (
          <Stack spacing={2.5}>
            <Box sx={{ p: 2.5, borderRadius: 4, border: `1px solid ${theme.fc.border}`, background: theme.fc.gradients.hero }}>
              <StatusChip status={p.status} map={PAYMENT_STATUS} />
              <Typography variant="stat" component="p" className="fc-num" sx={{ mt: 1.5, fontSize: '2.75rem' }}>{formatCurrency(p.amount, p.currency)}</Typography>
              <Typography variant="body2" color="text.secondary">{formatDateTime(p.paid_at || p.created_at)}</Typography>
              {p.refunded_amount > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary">{t('billing.payments.refunded')}</Typography>
                    <Typography variant="caption" className="fc-num" sx={{ fontWeight: 700, color: 'warning.main' }}>{formatCurrency(p.refunded_amount, p.currency)}</Typography>
                  </Stack>
                  <LinearProgress variant="determinate" value={Math.min(100, (p.refunded_amount / p.amount) * 100)} color="warning" sx={{ mt: 0.75, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.warning.main, 0.15) }} />
                </Box>
              )}
              {canRefund && p.refundable > 0 && (
                <Button sx={{ mt: 2 }} fullWidth variant="outlined" color="error" startIcon={<UndoRoundedIcon />} onClick={() => setRefundOpen(true)}>
                  {t('billing.payments.refund')} · <span className="fc-num" style={{ marginInlineStart: 4 }}>{formatCurrency(p.refundable, p.currency)}</span>
                </Button>
              )}
            </Box>

            {p.player && (
              <Box>
                <Typography variant="eyebrow" color="text.secondary">{t('billing.common.player')}</Typography>
                <Box sx={{ mt: 1 }}><UserAvatar user={p.player} showName subtitle={p.player.email} size={40} /></Box>
              </Box>
            )}

            <KeyValueList
              dense
              items={[
                { label: t('billing.common.method'), value: methodLabel(t, p.method) },
                { label: t('billing.common.provider'), value: providerLabel(t, p.provider) },
                { label: t('billing.common.invoice'), value: p.invoice ? <Link component={RouterLink} to={`/admin/invoices/${p.invoice.id}`} onClick={onClose} className="fc-num">{p.invoice.number || `#${p.invoice.id}`}</Link> : null },
                { label: t('billing.payments.refundable'), value: <span className="fc-num">{formatCurrency(p.refundable, p.currency)}</span> },
                { label: t('billing.payments.providerRef'), value: p.provider_payment_id ? <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }} dir="ltr">{p.provider_payment_id}</Typography> : null, hidden: !p.provider_payment_id },
                { label: t('billing.payments.recordedBy'), value: p.recorded_by?.name, hidden: !p.recorded_by },
                { label: t('billing.payments.failure'), value: p.failure_reason, hidden: !p.failure_reason },
              ]}
            />

            <Divider />
            <Box>
              <Typography variant="h6" component="h3" sx={{ mb: 1 }}>{t('billing.common.refunds')}</Typography>
              {(p.refunds || []).length === 0 ? (
                <Typography variant="body2" color="text.secondary">{t('billing.payments.noRefunds')}</Typography>
              ) : (
                <Stack spacing={1}>
                  {p.refunds.map((r) => (
                    <Stack key={r.id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, borderRadius: 2.5, border: `1px solid ${theme.fc.border}` }}>
                      <UndoRoundedIcon fontSize="small" sx={{ color: 'warning.main' }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{r.reason || t('billing.payments.refund')}</Typography>
                        <Typography variant="caption" color="text.secondary">{formatDateTime(r.created_at)}</Typography>
                      </Box>
                      <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>−{formatCurrency(r.amount, p.currency)}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}
      </Box>
      <RefundDialog
        open={refundOpen}
        payment={p}
        onClose={() => setRefundOpen(false)}
        onRefunded={() => {
          setRefundOpen(false)
          qc.invalidateQueries({ queryKey: PAY_QK })
          onChanged?.()
        }}
      />
    </Drawer>
  )
}
