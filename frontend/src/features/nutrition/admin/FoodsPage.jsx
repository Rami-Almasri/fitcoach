import { Button, Chip, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PublicRoundedIcon from '@mui/icons-material/PublicRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import { useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { adminFoodsApi, foodsApi } from '../api'

export function ScopeBadge({ scope, editable }) {
  const { t } = useTranslation()
  return scope === 'platform' ? (
    <Chip size="small" variant="outlined" icon={editable ? <PublicRoundedIcon /> : <LockRoundedIcon />} label={t('nutrition.admin.platform')} />
  ) : (
    <Chip size="small" color="primary" variant="outlined" label={t('nutrition.admin.gym')} />
  )
}

export default function FoodsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { formatNumber } = useFormat()
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'foods'] })
  const remove = async (row) => { try { await adminFoodsApi.remove(row.id); toast.success(t('nutrition.admin.foodDeleted')); refresh() } catch (e) { toast.error(e) } }

  return (
    <>
      <PageHeader title={t('nutrition.admin.foodsTitle')} subtitle={t('nutrition.admin.foodsSubtitle')} />
      <DataTable
        queryKey={['admin', 'foods']}
        fetcher={adminFoodsApi.list}
        defaultSort="name"
        columns={[
          {
            field: 'name', headerName: t('nutrition.admin.name'), primary: true, sortable: true,
            render: (r) => (<Stack><Typography sx={{ fontWeight: 700 }}>{r.name}</Typography>{r.brand && <Typography variant="caption" color="text.secondary">{r.brand}</Typography>}</Stack>),
          },
          { field: 'category', headerName: t('nutrition.admin.category'), hideOnMobile: true, render: (r) => r.category?.name || '—' },
          { field: 'serving', headerName: t('nutrition.admin.serving'), hideOnMobile: true, render: (r) => `${formatNumber(r.serving_size)} ${r.serving_unit?.code || ''}` },
          { field: 'calories', headerName: t('nutrition.kcal'), sortable: true, render: (r) => formatNumber(r.calories) },
          { field: 'macros', headerName: t('nutrition.admin.macros'), hideOnMobile: true, render: (r) => `${t('nutrition.macro.proteinShort')} ${formatNumber(r.protein_g)} · ${t('nutrition.macro.carbsShort')} ${formatNumber(r.carbs_g)} · ${t('nutrition.macro.fatShort')} ${formatNumber(r.fat_g)}` },
          { field: 'scope', headerName: t('nutrition.admin.scope'), render: (r) => <ScopeBadge scope={r.scope} editable={r.editable} /> },
          { field: 'is_active', headerName: t('common.status'), hideOnMobile: true, render: (r) => <StatusChip status={r.is_active ? 'active' : 'inactive'} map={{ active: { color: 'success' }, inactive: { color: 'default' } }} /> },
        ]}
        filters={[
          { key: 'category_id', type: 'asyncSelect', label: t('nutrition.admin.category'), fetcher: () => foodsApi.categories() },
          { key: 'scope', type: 'select', label: t('nutrition.admin.scope'), options: [{ value: 'platform', label: t('nutrition.admin.platform') }, { value: 'gym', label: t('nutrition.admin.gym') }] },
          { key: 'is_active', type: 'boolean', label: t('nutrition.admin.activeOnly') },
        ]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${row.id}/edit`), hidden: !row.editable },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, hidden: !row.editable, confirm: { destructive: true, description: row.name }, onClick: () => remove(row) },
        ]}
        onRowClick={(row) => row.editable && navigate(`${row.id}/edit`)}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="new">{t('nutrition.admin.newFood')}</Button>}
        emptyState={{ icon: <RestaurantRoundedIcon />, title: t('nutrition.admin.noFoods'), description: t('nutrition.admin.noFoodsText'), action: { label: t('nutrition.admin.newFood'), component: RouterLink, to: 'new' } }}
      />
    </>
  )
}
