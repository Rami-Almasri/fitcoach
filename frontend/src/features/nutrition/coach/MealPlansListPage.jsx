import { useState } from 'react'
import { Button, Chip, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import GroupAddRoundedIcon from '@mui/icons-material/GroupAddRounded'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import { useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { mealPlansApi } from '../api'
import AssignDialog from './AssignDialog'

const STATUS = { draft: { color: 'default' }, active: { color: 'success' }, archived: { color: 'warning' } }

export default function MealPlansListPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { formatNumber } = useFormat()
  const [assign, setAssign] = useState(null)
  const refresh = () => qc.invalidateQueries({ queryKey: ['coach', 'meal-plans'] })

  const duplicate = async (row) => {
    try {
      const copy = await mealPlansApi.duplicate(row.id)
      toast.success(t('nutrition.coach.duplicated'))
      refresh()
      navigate(`/coach/nutrition/meal-plans/${copy.id}/edit`)
    } catch (e) { toast.error(e) }
  }
  const remove = async (row) => {
    try { await mealPlansApi.remove(row.id); toast.success(t('nutrition.coach.deleted')); refresh() } catch (e) { toast.error(e) }
  }

  return (
    <>
      <PageHeader title={t('nutrition.coach.title')} subtitle={t('nutrition.coach.subtitle')} />
      <DataTable
        queryKey={['coach', 'meal-plans']}
        fetcher={mealPlansApi.list}
        defaultSort="-updated_at"
        columns={[
          {
            field: 'name', headerName: t('nutrition.coach.name'), sortable: true, primary: true,
            render: (r) => (
              <Stack spacing={0.25}>
                <Stack direction="row" spacing={1} alignItems="center"><Typography sx={{ fontWeight: 700 }}>{r.name}</Typography>{r.is_template && <Chip size="small" variant="outlined" label={t('nutrition.coach.template')} />}</Stack>
                {r.goal && <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>{r.goal}</Typography>}
              </Stack>
            ),
          },
          { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={STATUS} label={t(`nutrition.coach.status.${r.status}`)} /> },
          { field: 'total_calories', headerName: t('nutrition.calories'), sortable: true, render: (r) => `${formatNumber(Math.round(r.totals?.calories || 0))} ${t('nutrition.kcal')}` },
          { field: 'macros', headerName: t('nutrition.coach.macros'), hideOnMobile: true, render: (r) => `${t('nutrition.macro.proteinShort')} ${formatNumber(Math.round(r.totals?.protein_g || 0))} · ${t('nutrition.macro.carbsShort')} ${formatNumber(Math.round(r.totals?.carbs_g || 0))} · ${t('nutrition.macro.fatShort')} ${formatNumber(Math.round(r.totals?.fat_g || 0))}` },
          { field: 'meals_count', headerName: t('nutrition.coach.meals'), hideOnMobile: true, render: (r) => r.meals_count },
          { field: 'assignments_count', headerName: t('nutrition.coach.assigned'), hideOnMobile: true, render: (r) => r.assignments_count },
          { field: 'creator', headerName: t('nutrition.coach.creator'), hideOnMobile: true, render: (r) => r.creator?.name || '—' },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('common.status'), options: ['draft', 'active', 'archived'].map((v) => ({ value: v, label: t(`nutrition.coach.status.${v}`) })) },
          { key: 'is_template', type: 'boolean', label: t('nutrition.coach.templatesOnly') },
          { key: 'mine', type: 'boolean', label: t('nutrition.coach.mine') },
        ]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`/coach/nutrition/meal-plans/${row.id}/edit`), hidden: !row.editable },
          { key: 'assign', label: t('nutrition.coach.assign'), icon: <GroupAddRoundedIcon fontSize="small" />, onClick: () => setAssign(row) },
          { key: 'duplicate', label: t('nutrition.coach.duplicate'), icon: <ContentCopyRoundedIcon fontSize="small" />, onClick: () => duplicate(row) },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, hidden: !row.editable, confirm: { destructive: true, description: row.name }, onClick: () => remove(row) },
        ]}
        onRowClick={(row) => (row.editable ? navigate(`/coach/nutrition/meal-plans/${row.id}/edit`) : setAssign(row))}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to="/coach/nutrition/meal-plans/new">{t('nutrition.coach.new')}</Button>}
        emptyState={{ icon: <RestaurantMenuRoundedIcon />, title: t('nutrition.coach.empty'), description: t('nutrition.coach.emptyText'), action: { label: t('nutrition.coach.new'), component: RouterLink, to: '/coach/nutrition/meal-plans/new' } }}
      />
      {assign && <AssignDialog plan={assign} onClose={() => setAssign(null)} onDone={() => { setAssign(null); refresh() }} />}
    </>
  )
}
