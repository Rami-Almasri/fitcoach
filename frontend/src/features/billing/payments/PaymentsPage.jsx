import { useMemo, useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip, useServerTable } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { paymentsApi, playerOptions, saveBlob } from '../api'
import { PAYMENT_METHODS, PAYMENT_STATUS, PAYMENT_STATUSES, PROVIDERS } from '../constants'
import { MoneyCell, PlayerCell, methodLabel, providerLabel } from '../components/bits'
import PaymentDetailDrawer, { PAY_QK } from './PaymentDetailDrawer'
import RefundDialog from './RefundDialog'
import { useQueryClient } from '@tanstack/react-query'

/** Admin › Payments: list, detail drawer, refunds and CSV export. */
export default function PaymentsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatCurrency, formatDateTime } = useFormat()
  const canExport = useCan('reports.export')
  const canRefund = useCan('payments.refund')
  const [params, setParams] = useSearchParams()
  const openId = params.get('payment')
  const [refunding, setRefunding] = useState(null)
  const [exporting, setExporting] = useState(false)

  const filters = useMemo(
    () => [
      { key: 'status', type: 'multiselect', label: t('common.status'), options: PAYMENT_STATUSES.map((s) => ({ value: s, label: t(`billing.paymentStatus.${s}`) })) },
      { key: 'provider', type: 'select', label: t('billing.common.provider'), options: PROVIDERS.map((p) => ({ value: p, label: providerLabel(t, p) })) },
      { key: 'method', type: 'select', label: t('billing.common.method'), options: PAYMENT_METHODS.map((m) => ({ value: m, label: methodLabel(t, m) })) },
      { key: 'player_id', type: 'asyncSelect', label: t('billing.common.player'), fetcher: playerOptions, mapOption: (r) => ({ value: r.id, label: r.name }) },
      { key: 'paid_at', type: 'dateRange', label: t('billing.common.paidAt') },
    ],
    [t],
  )
  const table = useServerTable({ filters, defaultSort: '-created_at' })

  const setOpen = (id) => {
    const next = new URLSearchParams(params)
    if (id) next.set('payment', String(id))
    else next.delete('payment')
    setParams(next, { replace: true })
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      // eslint-disable-next-line no-unused-vars
      const { page, per_page, ...rest } = table.params
      const res = await paymentsApi.exportCsv(rest)
      saveBlob(res, 'payments.csv')
      toast.success(t('billing.payments.exported'))
    } catch (e) {
      toast.error(e)
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title={t('billing.payments.title')}
        subtitle={t('billing.payments.subtitle')}
        actions={
          canExport && (
            <Button variant="outlined" color="inherit" startIcon={<FileDownloadRoundedIcon />} onClick={exportCsv} disabled={exporting}>
              {exporting ? t('common.working') : t('billing.payments.exportCsv')}
            </Button>
          )
        }
      />
      <DataTable
        table={table}
        queryKey={PAY_QK}
        fetcher={paymentsApi.list}
        filters={filters}
        defaultSort="-created_at"
        columns={[
          {
            field: 'amount',
            headerName: t('billing.common.amount'),
            sortable: true,
            primary: true,
            render: (p) => (
              <Box>
                <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{formatCurrency(p.amount, p.currency)}</Typography>
                {p.refunded_amount > 0 && (
                  <Typography variant="caption" className="fc-num" sx={{ color: 'warning.main', fontWeight: 600 }}>
                    −{formatCurrency(p.refunded_amount, p.currency)}
                  </Typography>
                )}
              </Box>
            ),
          },
          { field: 'status', headerName: t('common.status'), render: (p) => <StatusChip status={p.status} map={PAYMENT_STATUS} /> },
          { field: 'player', headerName: t('billing.common.player'), render: (p) => <PlayerCell player={p.player} size={28} /> },
          {
            field: 'method',
            headerName: t('billing.common.method'),
            hideOnMobile: true,
            render: (p) => (
              <Stack spacing={0}>
                <Typography variant="body2">{methodLabel(t, p.method)}</Typography>
                <Typography variant="caption" color="text.secondary">{providerLabel(t, p.provider)}</Typography>
              </Stack>
            ),
          },
          { field: 'invoice', headerName: t('billing.common.invoice'), hideOnMobile: true, render: (p) => <Typography variant="body2" className="fc-num" color="text.secondary">{p.invoice?.number || '—'}</Typography> },
          { field: 'paid_at', headerName: t('billing.common.paidAt'), sortable: true, render: (p) => <Typography variant="body2" className="fc-num">{p.paid_at ? formatDateTime(p.paid_at) : '—'}</Typography> },
        ]}
        rowActions={(p) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => setOpen(p.id) },
          { key: 'refund', label: t('billing.payments.refund'), icon: <UndoRoundedIcon fontSize="small" />, color: 'error', divider: true, onClick: () => setRefunding(p), hidden: !canRefund || !(p.refundable > 0) },
        ]}
        onRowClick={(p) => setOpen(p.id)}
        renderMobileCard={(p) => (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <PlayerCell player={p.player} size={32} />
            </Box>
            <Stack alignItems="flex-end" spacing={0.5}>
              <MoneyCell amount={p.amount} currency={p.currency} secondary={p.paid_at ? formatDateTime(p.paid_at) : null} />
              <StatusChip status={p.status} map={PAYMENT_STATUS} />
            </Stack>
          </Stack>
        )}
        emptyState={{ icon: <PaymentsRoundedIcon />, title: t('billing.payments.empty'), description: t('billing.payments.emptyText') }}
      />
      <PaymentDetailDrawer id={openId ? Number(openId) : null} onClose={() => setOpen(null)} />
      <RefundDialog
        open={Boolean(refunding)}
        payment={refunding}
        onClose={() => setRefunding(null)}
        onRefunded={() => {
          setRefunding(null)
          qc.invalidateQueries({ queryKey: PAY_QK })
        }}
      />
    </>
  )
}
