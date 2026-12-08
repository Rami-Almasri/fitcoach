import { useState } from 'react'
import {
  Box, Button, Grid2 as Grid, IconButton, Link, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography, alpha, useTheme,
} from '@mui/material'
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import ReportRoundedIcon from '@mui/icons-material/ReportRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DetailSkeleton, EmptyState, ErrorState, ListCard, PageHeader, SectionCard, StatusChip, UserAvatar } from '../../../components'
import { useAuth } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { invoicesApi } from '../api'
import { PAYMENT_STATUS } from '../constants'
import { TotalsRow, methodLabel } from '../components/bits'
import RecordPaymentDialog from './RecordPaymentDialog'
import useInvoiceActions, { INV_QK } from './useInvoiceActions'
import { InvoiceStatus, isOverdue } from './InvoicesPage'
import PaymentDetailDrawer from '../payments/PaymentDetailDrawer'

/** Invoice document body (shared look between admin detail and the editor preview). */
export function InvoiceDocument({ invoice: inv, gymName }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatCurrency, formatDate, formatNumber } = useFormat()
  return (
    <Box sx={{ borderRadius: 4, border: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.paper, overflow: 'hidden' }}>
      <Box sx={{ height: 6, background: theme.fc.gradients.primary }} />
      <Box sx={{ p: { xs: 2.5, md: 4 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="eyebrow" color="text.secondary">{t('billing.common.invoice')}</Typography>
            <Typography variant="h3" component="p" className="fc-num" sx={{ mt: 0.5, fontWeight: 800 }}>{inv.number || t('billing.invoices.draftNumber')}</Typography>
            {gymName && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{gymName}</Typography>}
          </Box>
          <Box sx={{ textAlign: { sm: 'end' } }}>
            <Typography variant="eyebrow" color="text.secondary">{inv.balance > 0 && inv.status !== 'void' && inv.status !== 'draft' ? t('billing.common.balance') : t('billing.common.total')}</Typography>
            <Typography variant="stat" component="p" className="fc-num" sx={{ fontSize: '2.25rem', mt: 0.5 }}>
              {formatCurrency(inv.balance > 0 && inv.status !== 'void' && inv.status !== 'draft' ? inv.balance : inv.total, inv.currency)}
            </Typography>
            {inv.due_date && (
              <Typography variant="body2" color={isOverdue(inv) ? 'error.main' : 'text.secondary'} sx={{ fontWeight: isOverdue(inv) ? 700 : 400 }}>
                {t('billing.common.dueDate')}: {formatDate(inv.due_date)}
              </Typography>
            )}
          </Box>
        </Stack>

        <Grid container spacing={2} sx={{ mt: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="eyebrow" color="text.secondary">{t('billing.invoices.billTo')}</Typography>
            <Box sx={{ mt: 1 }}>
              {inv.player ? <UserAvatar user={inv.player} showName subtitle={inv.player.email} size={36} /> : <Typography variant="body2" color="text.secondary">{t('billing.common.noPlayer')}</Typography>}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="eyebrow" color="text.secondary">{t('billing.invoices.details')}</Typography>
            <Stack spacing={0.25} sx={{ mt: 1 }}>
              <TotalsRow muted label={t('billing.common.issueDate')} value={inv.issue_date ? formatDate(inv.issue_date) : '—'} />
              {inv.paid_at && <TotalsRow muted label={t('billing.common.paidAt')} value={formatDate(inv.paid_at)} />}
              {inv.coupon && <TotalsRow muted label={t('billing.common.coupon')} value={inv.coupon.code} />}
            </Stack>
          </Grid>
        </Grid>

        <Box sx={{ mt: 3, mx: { xs: -2.5, md: 0 }, overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 480 }}>
            <TableHead>
              <TableRow>
                <TableCell>{t('billing.common.description')}</TableCell>
                <TableCell align="right">{t('billing.common.qty')}</TableCell>
                <TableCell align="right">{t('billing.common.perUnit')}</TableCell>
                <TableCell align="right">{t('billing.common.total')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(inv.items || []).map((it, i) => (
                <TableRow key={it.id ?? i}>
                  <TableCell sx={{ wordBreak: 'break-word' }}>{it.description || '—'}</TableCell>
                  <TableCell align="right" className="fc-num">{formatNumber(it.quantity)}</TableCell>
                  <TableCell align="right" className="fc-num">{formatCurrency(it.unit_price, inv.currency)}</TableCell>
                  <TableCell align="right" className="fc-num" sx={{ fontWeight: 600 }}>{formatCurrency(it.total ?? it.quantity * it.unit_price, inv.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        <Box sx={{ mt: 2, maxWidth: 340, marginInlineStart: 'auto' }}>
          <TotalsRow label={t('billing.common.subtotal')} value={formatCurrency(inv.subtotal, inv.currency)} />
          {inv.discount_total > 0 && <TotalsRow label={t('billing.common.discount')} value={`−${formatCurrency(inv.discount_total, inv.currency)}`} color="success.main" />}
          {inv.tax_percent > 0 && <TotalsRow muted label={t('billing.common.tax', { percent: formatNumber(inv.tax_percent) })} value={formatCurrency(inv.tax_total, inv.currency)} />}
          <Box sx={{ my: 1, height: '1px', bgcolor: theme.fc.border }} />
          <TotalsRow strong label={t('billing.common.total')} value={formatCurrency(inv.total, inv.currency)} />
          {inv.amount_paid > 0 && <TotalsRow muted label={t('billing.invoices.amountPaid')} value={`−${formatCurrency(inv.amount_paid, inv.currency)}`} />}
          {inv.status !== 'draft' && inv.status !== 'void' && (
            <Box sx={{ mt: 1, px: 1.5, py: 1, borderRadius: 2, bgcolor: alpha(inv.balance > 0 ? theme.palette.warning.main : theme.palette.success.main, 0.1) }}>
              <TotalsRow strong label={t('billing.common.balance')} value={formatCurrency(inv.balance, inv.currency)} />
            </Box>
          )}
        </Box>

        {inv.notes && (
          <Box sx={{ mt: 3, p: 2, borderRadius: 2.5, bgcolor: theme.fc.surface.sunken }}>
            <Typography variant="eyebrow" color="text.secondary">{t('billing.common.notes')}</Typography>
            <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{inv.notes}</Typography>
          </Box>
        )}
      </Box>
    </Box>
  )
}

/** Admin › Invoice detail. */
export default function InvoiceDetailPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { formatCurrency, formatDate } = useFormat()
  const [menu, setMenu] = useState(null)
  const [recording, setRecording] = useState(false)
  const [paymentId, setPaymentId] = useState(null)
  const query = useQuery({ queryKey: [...INV_QK, id], queryFn: () => invoicesApi.get(id) })
  const actions = useInvoiceActions({ onDeleted: () => navigate('..', { relative: 'path' }) })

  if (query.isLoading) return <DetailSkeleton />
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} title={query.error?.status === 404 ? t('billing.invoices.notFound') : undefined} />
  const inv = query.data
  const a = actions.available(inv)
  const menuItems = [
    a.uncollectible && { key: 'uncollectible', icon: <ReportRoundedIcon fontSize="small" />, label: t('billing.invoices.uncollectible'), onClick: () => actions.uncollectible(inv) },
    a.void && { key: 'void', icon: <BlockRoundedIcon fontSize="small" />, label: t('billing.invoices.void'), onClick: () => actions.void(inv), danger: true },
    a.remove && { key: 'remove', icon: <DeleteOutlineRoundedIcon fontSize="small" />, label: t('billing.invoices.delete'), onClick: () => actions.remove(inv), danger: true },
  ].filter(Boolean)

  return (
    <>
      <PageHeader
        title={inv.number || t('billing.invoices.draftNumber')}
        documentTitle={`${t('billing.common.invoice')} ${inv.number || ''}`}
        actions={
          <>
            {a.record && <Button variant="contained" color="success" startIcon={<PaymentsRoundedIcon />} onClick={() => setRecording(true)}>{t('billing.invoices.recordPayment')}</Button>}
            {a.finalize && <Button variant="contained" startIcon={<TaskAltRoundedIcon />} onClick={() => actions.finalize(inv)}>{t('billing.invoices.finalize')}</Button>}
            {a.edit && <Button variant="outlined" color="inherit" startIcon={<EditRoundedIcon />} component={RouterLink} to="edit">{t('billing.invoices.edit')}</Button>}
            {a.print && <Button variant="outlined" color="inherit" startIcon={<PrintRoundedIcon />} onClick={() => actions.print(inv)}>{t('billing.invoices.print')}</Button>}
            {menuItems.length > 0 && (
              <>
                <Tooltip title={t('common.more')}>
                  <IconButton onClick={(e) => setMenu(e.currentTarget)} aria-label={t('common.more')} sx={{ border: 1, borderColor: 'divider' }}><MoreHorizRoundedIcon /></IconButton>
                </Tooltip>
                <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                  {menuItems.map((m) => (
                    <MenuItem key={m.key} onClick={() => (setMenu(null), m.onClick())} sx={m.danger ? { color: 'error.main' } : undefined}>
                      <ListItemIcon sx={{ color: 'inherit' }}>{m.icon}</ListItemIcon>
                      <ListItemText>{m.label}</ListItemText>
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
          </>
        }
      >
        <InvoiceStatus invoice={inv} />
      </PageHeader>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <InvoiceDocument invoice={inv} gymName={user?.gym?.name} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            <ListCard
              title={t('billing.common.payments')}
              items={(inv.payments || []).map((p) => ({
                id: p.id,
                leading: <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.success.main, 0.12), color: 'success.main' }}><PaymentsRoundedIcon fontSize="small" /></Box>,
                primary: <span className="fc-num">{formatCurrency(p.amount, p.currency)}</span>,
                secondary: `${methodLabel(t, p.method)} · ${formatDate(p.paid_at || p.created_at)}`,
                trailing: <StatusChip status={p.status} map={PAYMENT_STATUS} />,
                onClick: () => setPaymentId(p.id),
              }))}
              empty={<EmptyState compact icon={<PaymentsRoundedIcon />} title={t('billing.invoices.noPayments')} />}
            />
            {inv.membership_id && (
              <SectionCard interactive onClick={() => navigate(`/admin/memberships/${inv.membership_id}`)}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <CardMembershipRoundedIcon color="primary" />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{t('billing.invoices.membership')}</Typography>
                    <Link component="span" variant="caption" underline="none">#{inv.membership_id}</Link>
                  </Box>
                </Stack>
              </SectionCard>
            )}
          </Stack>
        </Grid>
      </Grid>

      <RecordPaymentDialog
        open={recording}
        invoice={inv}
        onClose={() => setRecording(false)}
        onRecorded={() => {
          setRecording(false)
          query.refetch()
        }}
      />
      <PaymentDetailDrawer id={paymentId} onClose={() => setPaymentId(null)} onChanged={() => query.refetch()} />
    </>
  )
}
