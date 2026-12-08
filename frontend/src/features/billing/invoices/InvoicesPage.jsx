import { useState } from 'react'
import { Box, Button, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PrintRoundedIcon from '@mui/icons-material/PrintRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import BlockRoundedIcon from '@mui/icons-material/BlockRounded'
import ReportRoundedIcon from '@mui/icons-material/ReportRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { invoicesApi, playerOptions } from '../api'
import { INVOICE_STATUS, INVOICE_STATUSES, daysUntil } from '../constants'
import { MoneyCell, PlayerCell } from '../components/bits'
import RecordPaymentDialog from './RecordPaymentDialog'
import useInvoiceActions, { INV_QK } from './useInvoiceActions'

/** Overdue = open/uncollectible with a due date in the past. */
export const isOverdue = (inv) => ['open', 'uncollectible'].includes(inv.status) && inv.due_date && daysUntil(`${inv.due_date}T23:59:59`) < 0

export function InvoiceStatus({ invoice }) {
  const { t } = useTranslation()
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
      <StatusChip status={invoice.status} map={INVOICE_STATUS} />
      {isOverdue(invoice) && <StatusChip status="overdue" map={{ overdue: { color: 'error', label: t('billing.invoices.overdue') } }} dot={false} />}
    </Stack>
  )
}

/** Admin › Invoices list. */
export default function InvoicesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { formatDate, formatCurrency } = useFormat()
  const canManage = useCan('invoices.manage')
  const actions = useInvoiceActions()
  const [recording, setRecording] = useState(null)

  return (
    <>
      <PageHeader
        title={t('billing.invoices.title')}
        subtitle={t('billing.invoices.subtitle')}
        actions={
          canManage && (
            <Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">
              {t('billing.invoices.new')}
            </Button>
          )
        }
      />
      <DataTable
        queryKey={INV_QK}
        fetcher={invoicesApi.list}
        defaultSort="-created_at"
        columns={[
          {
            field: 'number',
            headerName: t('billing.common.invoice'),
            sortable: true,
            primary: true,
            render: (inv) => (
              <Box>
                <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700, color: inv.number ? 'text.primary' : 'text.secondary' }}>
                  {inv.number || t('billing.invoices.draftNumber')}
                </Typography>
                <Typography variant="caption" color="text.secondary" className="fc-num">{formatDate(inv.issue_date || inv.created_at)}</Typography>
              </Box>
            ),
          },
          { field: 'player', headerName: t('billing.common.player'), render: (inv) => <PlayerCell player={inv.player} size={28} /> },
          { field: 'status', headerName: t('common.status'), render: (inv) => <InvoiceStatus invoice={inv} /> },
          { field: 'due_date', headerName: t('billing.common.dueDate'), sortable: true, hideOnMobile: true, render: (inv) => <Typography variant="body2" className="fc-num" color={isOverdue(inv) ? 'error.main' : 'text.primary'} sx={{ fontWeight: isOverdue(inv) ? 700 : 400 }}>{inv.due_date ? formatDate(inv.due_date) : '—'}</Typography> },
          {
            field: 'total',
            headerName: t('billing.common.total'),
            sortable: true,
            align: 'right',
            render: (inv) => <MoneyCell amount={inv.total} currency={inv.currency} secondary={inv.balance > 0 && inv.status !== 'draft' && inv.status !== 'void' ? `${t('billing.common.balance')}: ${formatCurrency(inv.balance, inv.currency)}` : null} />,
          },
        ]}
        filters={[
          { key: 'status', type: 'multiselect', label: t('common.status'), options: INVOICE_STATUSES.map((s) => ({ value: s, label: t(`billing.invoiceStatus.${s}`) })) },
          { key: 'player_id', type: 'asyncSelect', label: t('billing.common.player'), fetcher: playerOptions, mapOption: (r) => ({ value: r.id, label: r.name }) },
          { key: 'issue_date', type: 'dateRange', label: t('billing.common.issueDate') },
          { key: 'due_date', type: 'dateRange', label: t('billing.common.dueDate') },
        ]}
        rowActions={(inv) => {
          const a = actions.available(inv)
          return [
            { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(inv.id)) },
            { key: 'edit', label: t('billing.invoices.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${inv.id}/edit`), hidden: !a.edit },
            { key: 'print', label: t('billing.invoices.print'), icon: <PrintRoundedIcon fontSize="small" />, onClick: () => actions.print(inv), hidden: !a.print },
            { key: 'finalize', label: t('billing.invoices.finalize'), icon: <TaskAltRoundedIcon fontSize="small" />, onClick: () => actions.finalize(inv), hidden: !a.finalize, divider: true },
            { key: 'record', label: t('billing.invoices.recordPayment'), icon: <PaymentsRoundedIcon fontSize="small" />, onClick: () => setRecording(inv), hidden: !a.record, divider: true },
            { key: 'uncollectible', label: t('billing.invoices.uncollectible'), icon: <ReportRoundedIcon fontSize="small" />, onClick: () => actions.uncollectible(inv), hidden: !a.uncollectible },
            { key: 'void', label: t('billing.invoices.void'), icon: <BlockRoundedIcon fontSize="small" />, color: 'error', onClick: () => actions.void(inv), hidden: !a.void },
            { key: 'delete', label: t('billing.invoices.delete'), icon: <DeleteOutlineRoundedIcon fontSize="small" />, color: 'error', divider: true, onClick: () => actions.remove(inv), hidden: !a.remove },
          ]
        }}
        onRowClick={(inv) => navigate(String(inv.id))}
        emptyState={{
          icon: <ReceiptLongRoundedIcon />,
          title: t('billing.invoices.empty'),
          description: t('billing.invoices.emptyText'),
          action: canManage ? { label: t('billing.invoices.new'), onClick: () => navigate('new') } : undefined,
        }}
      />
      <RecordPaymentDialog
        open={Boolean(recording)}
        invoice={recording}
        onClose={() => setRecording(null)}
        onRecorded={() => {
          setRecording(null)
          qc.invalidateQueries({ queryKey: INV_QK })
        }}
      />
    </>
  )
}
