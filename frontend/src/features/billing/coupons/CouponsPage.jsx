import { useState } from 'react'
import { Box, Button, Chip, IconButton, LinearProgress, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { couponsApi, plansApi } from '../api'
import { COUPON_STATUS, couponState } from '../constants'
import CouponDialog from './CouponDialog'

const QK = ['admin', 'billing', 'coupons']

/** Admin › Coupons. */
export default function CouponsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatCurrency, formatDate, formatNumber } = useFormat()
  const [editing, setEditing] = useState(null)
  const plansQuery = useQuery({ queryKey: ['admin', 'billing', 'plans', 'options'], queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order' }) })
  const planName = (id) => (plansQuery.data?.data || []).find((p) => p.id === id)?.name || `#${id}`
  const refresh = () => qc.invalidateQueries({ queryKey: QK })

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      toast.success(code)
    } catch {
      /* clipboard unavailable */
    }
  }
  const discount = (c) => (c.type === 'percent' ? `${formatNumber(c.value)}%` : formatCurrency(c.value, c.currency))

  return (
    <>
      <PageHeader
        title={t('billing.coupons.title')}
        subtitle={t('billing.coupons.subtitle')}
        actions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setEditing({})}>{t('billing.coupons.new')}</Button>}
      />
      <DataTable
        queryKey={QK}
        fetcher={couponsApi.list}
        defaultSort="-created_at"
        columns={[
          {
            field: 'code',
            headerName: t('billing.coupons.code'),
            sortable: true,
            primary: true,
            render: (c) => (
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Box dir="ltr" sx={{ px: 1, py: 0.25, borderRadius: 1.5, border: `1px dashed ${alpha(theme.fc.brand.primary, 0.6)}`, bgcolor: alpha(theme.fc.brand.primary, 0.08), fontFamily: 'monospace', fontWeight: 800, letterSpacing: '0.06em', fontSize: '0.8125rem' }}>
                  {c.code}
                </Box>
                <Tooltip title={c.code}>
                  <IconButton size="small" onClick={(e) => (e.stopPropagation(), copy(c.code))} aria-label={`copy ${c.code}`}><ContentCopyRoundedIcon sx={{ fontSize: 15 }} /></IconButton>
                </Tooltip>
              </Stack>
            ),
          },
          { field: 'value', headerName: t('billing.coupons.value'), render: (c) => <Typography variant="body2" className="fc-num" sx={{ fontWeight: 700 }}>{t('billing.coupons.off', { value: discount(c) })}</Typography> },
          {
            field: 'times_redeemed',
            headerName: t('billing.coupons.redemptions'),
            sortable: true,
            render: (c) => (
              <Box sx={{ minWidth: 110 }}>
                <Typography variant="body2" className="fc-num" sx={{ fontWeight: 600 }}>
                  {formatNumber(c.times_redeemed)}
                  <Typography component="span" variant="caption" color="text.secondary"> / {c.usage_limit ? formatNumber(c.usage_limit) : '∞'}</Typography>
                </Typography>
                {c.usage_limit > 0 && <LinearProgress variant="determinate" value={Math.min(100, (c.times_redeemed / c.usage_limit) * 100)} sx={{ mt: 0.5, height: 4, borderRadius: 2 }} />}
              </Box>
            ),
          },
          {
            field: 'expires_at',
            headerName: t('billing.coupons.validity'),
            sortable: true,
            hideOnMobile: true,
            render: (c) => (
              <Typography variant="body2" className="fc-num" color="text.secondary">
                {c.starts_at ? formatDate(c.starts_at) : '…'} – {c.expires_at ? formatDate(c.expires_at) : t('billing.coupons.noExpiry')}
              </Typography>
            ),
          },
          {
            field: 'applicable_plan_ids',
            headerName: t('billing.coupons.plans'),
            hideOnMobile: true,
            render: (c) =>
              c.applicable_plan_ids?.length ? (
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  {c.applicable_plan_ids.slice(0, 2).map((id) => <Chip key={id} size="small" label={planName(id)} />)}
                  {c.applicable_plan_ids.length > 2 && <Chip size="small" variant="outlined" label={`+${c.applicable_plan_ids.length - 2}`} />}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">{t('billing.coupons.allPlans')}</Typography>
              ),
          },
          { field: 'is_active', headerName: t('common.status'), render: (c) => <StatusChip status={couponState(c)} map={COUPON_STATUS} /> },
        ]}
        filters={[
          { key: 'is_active', type: 'boolean', label: t('billing.coupons.active') },
          { key: 'type', type: 'select', label: t('billing.coupons.type'), options: [{ value: 'percent', label: t('billing.coupons.percent') }, { value: 'fixed', label: t('billing.coupons.fixed') }] },
          { key: 'expires_at', type: 'dateRange', label: t('billing.coupons.expires') },
        ]}
        rowActions={(c) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setEditing(c) },
          {
            key: 'delete',
            label: t('common.delete'),
            icon: <DeleteOutlineRoundedIcon fontSize="small" />,
            color: 'error',
            divider: true,
            confirm: { destructive: true, title: t('billing.coupons.deleteTitle'), description: c.code, consequence: t('billing.coupons.deleteConsequence') },
            onClick: async () => {
              await couponsApi.remove(c.id)
              toast.success(t('billing.coupons.deleted'))
              refresh()
            },
          },
        ]}
        onRowClick={(c) => setEditing(c)}
        emptyState={{ icon: <LocalOfferRoundedIcon />, title: t('billing.coupons.empty'), description: t('billing.coupons.emptyText'), action: { label: t('billing.coupons.new'), onClick: () => setEditing({}) } }}
      />
      <CouponDialog
        open={Boolean(editing)}
        coupon={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null)
          refresh()
        }}
      />
    </>
  )
}
