import { useState } from 'react'
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useCan } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { membershipsApi, plansApi } from '../api'
import { MEMBERSHIP_STATUS, MEMBERSHIP_STATUSES, intervalLabel } from '../constants'
import { PeriodEnd, PlayerCell } from '../components/bits'
import AssignMembershipDialog from './AssignMembershipDialog'
import MembershipActionDialog, { ACTION_ICONS, availableActions } from './MembershipActionDialog'

export const MS_QK = ['admin', 'billing', 'memberships']
const LIVE = ['trial', 'active', 'past_due', 'paused']

/** Admin › Memberships list. */
export default function MembershipsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { formatCurrency, formatDate } = useFormat()
  const canManage = useCan('memberships.manage')
  const [params, setParams] = useSearchParams()
  const expiring = params.get('expiring') || ''
  const [assignOpen, setAssignOpen] = useState(false)
  const [action, setAction] = useState(null) // { action, membership }
  const plansQuery = useQuery({ queryKey: ['admin', 'billing', 'plans', 'options'], queryFn: () => plansApi.list({ per_page: 100, sort: 'sort_order' }) })
  const planOptions = (plansQuery.data?.data || []).map((p) => ({ value: String(p.id), label: p.name }))

  const setExpiring = (_, v) => {
    const next = new URLSearchParams(params)
    if (v) next.set('expiring', v)
    else next.delete('expiring')
    next.delete('page')
    setParams(next, { replace: true })
  }
  const refresh = () => qc.invalidateQueries({ queryKey: MS_QK })

  return (
    <>
      <PageHeader
        title={t('billing.memberships.title')}
        subtitle={t('billing.memberships.subtitle')}
        actions={
          canManage && (
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setAssignOpen(true)}>
              {t('billing.memberships.assign')}
            </Button>
          )
        }
      >
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{t('billing.memberships.expiringWithin')}</Typography>
          <ToggleButtonGroup size="small" exclusive value={expiring} onChange={setExpiring} aria-label={t('billing.memberships.expiringWithin')}>
            <ToggleButton value="">{t('billing.memberships.anyTime')}</ToggleButton>
            {['7', '14', '30'].map((d) => (
              <ToggleButton key={d} value={d}>{t('billing.memberships.expiringDays', { count: Number(d) })}</ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
      </PageHeader>

      <DataTable
        queryKey={MS_QK}
        fetcher={membershipsApi.list}
        defaultSort="-created_at"
        extraParams={expiring ? { expiring_within: Number(expiring) } : undefined}
        searchPlaceholder={t('table.searchPlaceholder')}
        columns={[
          { field: 'player', headerName: t('billing.common.player'), primary: true, render: (m) => <PlayerCell player={m.player} /> },
          {
            field: 'plan',
            headerName: t('billing.common.plan'),
            render: (m) => (
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{m.plan?.name || '—'}</Typography>
                <Typography variant="caption" color="text.secondary" className="fc-num">
                  {formatCurrency(m.price, m.currency)} {intervalLabel(t, m.plan)}
                </Typography>
              </Box>
            ),
          },
          {
            field: 'status',
            headerName: t('common.status'),
            sortable: true,
            render: (m) => (
              <Stack spacing={0.5} alignItems="flex-start">
                <StatusChip status={m.status} map={MEMBERSHIP_STATUS} />
                {m.cancel_at_period_end && LIVE.includes(m.status) && <Typography variant="caption" color="warning.main" sx={{ fontWeight: 600 }}>{t('billing.memberships.cancelsAtEnd')}</Typography>}
              </Stack>
            ),
          },
          { field: 'current_period_end', headerName: t('billing.memberships.periodEnd'), sortable: true, render: (m) => <PeriodEnd date={m.current_period_end || m.ends_at} live={LIVE.includes(m.status)} /> },
          { field: 'starts_at', headerName: t('billing.memberships.started'), sortable: true, hideOnMobile: true, defaultHidden: false, render: (m) => <Typography variant="body2" className="fc-num">{formatDate(m.starts_at)}</Typography> },
        ]}
        filters={[
          { key: 'status', type: 'multiselect', label: t('common.status'), options: MEMBERSHIP_STATUSES.map((s) => ({ value: s, label: t(`billing.membershipStatus.${s}`) })) },
          { key: 'plan_id', type: 'select', label: t('billing.common.plan'), options: planOptions },
          { key: 'current_period_end', type: 'dateRange', label: t('billing.memberships.periodEnd') },
        ]}
        rowActions={(m) => [
          { key: 'view', label: t('common.view'), icon: <VisibilityRoundedIcon fontSize="small" />, onClick: () => navigate(String(m.id)) },
          ...(canManage
            ? availableActions(m).map((a, i) => ({
                key: a,
                label: t(`billing.memberships.action.${a}`),
                icon: <Box sx={{ display: 'flex', '& svg': { fontSize: 18 } }}>{ACTION_ICONS[a]}</Box>,
                color: a === 'cancel' ? 'error' : undefined,
                divider: i === 0 || a === 'cancel',
                onClick: () => setAction({ action: a, membership: m }),
              }))
            : []),
        ]}
        onRowClick={(m) => navigate(String(m.id))}
        emptyState={{
          icon: <CardMembershipRoundedIcon />,
          title: t('billing.memberships.empty'),
          description: t('billing.memberships.emptyText'),
          action: canManage ? { label: t('billing.memberships.assign'), onClick: () => setAssignOpen(true) } : undefined,
        }}
      />

      <AssignMembershipDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        onAssigned={(m) => {
          setAssignOpen(false)
          refresh()
          const id = m?.membership?.id ?? m?.id
          if (id) navigate(String(id))
        }}
      />
      <MembershipActionDialog
        open={Boolean(action)}
        action={action?.action}
        membership={action?.membership}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null)
          refresh()
        }}
      />
    </>
  )
}
