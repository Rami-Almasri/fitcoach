import { useState } from 'react'
import { Button, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import LeaderboardRoundedIcon from '@mui/icons-material/LeaderboardRounded'
import { useTranslation } from 'react-i18next'
import { DataTable, StatusChip } from '../../../components'
import { FormNumberField, FormSelect, FormSwitch, FormTranslatableField } from '../../../components/form'
import { leaderboardConfigApi } from '../api'
import { ACTIVE_MAP, BOARD_METRICS, BOARD_PERIODS, cleanTranslatable, translationsOf } from '../lib/meta'
import CrudDialog, { useLibraryRefresh, useLibraryRemove } from './CrudDialog'

const QK = ['admin', 'gamification', 'leaderboards']

/** Leaderboard configuration admin tab. */
export default function LeaderboardsTab() {
  const { t } = useTranslation()
  const refresh = useLibraryRefresh()
  const remove = useLibraryRemove({ api: leaderboardConfigApi, queryKey: QK })
  const [dialog, setDialog] = useState(null)
  const metricOpts = BOARD_METRICS.map((m) => ({ value: m, label: t(`gamification.boardMetrics.${m}`) }))
  const periodOpts = BOARD_PERIODS.map((p) => ({ value: p, label: t(`gamification.boardPeriods.${p}`) }))
  return (
    <>
      <DataTable
        queryKey={QK}
        urlKey="boards"
        fetcher={leaderboardConfigApi.list}
        defaultSort="sort_order"
        searchable={false}
        columns={[
          {
            field: 'name',
            headerName: t('gamification.boards.fields.name'),
            primary: true,
            render: (r) => (
              <Stack direction="row" spacing={1.25} alignItems="center">
                <LeaderboardRoundedIcon color="primary" fontSize="small" />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.name}</Typography>
              </Stack>
            ),
          },
          { field: 'metric', headerName: t('gamification.boards.fields.metric'), render: (r) => t(`gamification.boardMetrics.${r.metric}`, { defaultValue: r.metric }) },
          { field: 'period', headerName: t('gamification.boards.fields.period'), render: (r) => t(`gamification.boardPeriods.${r.period}`, { defaultValue: r.period }) },
          { field: 'sort_order', headerName: t('gamification.order'), sortable: true, align: 'right', hideOnMobile: true, render: (r) => <span className="fc-num">{r.sort_order}</span> },
          { field: 'is_active', headerName: t('common.status'), render: (r) => <StatusChip status={r.is_active ? 'active' : 'inactive'} map={ACTIVE_MAP} /> },
        ]}
        filters={[
          { key: 'metric', type: 'select', label: t('gamification.boards.fields.metric'), options: metricOpts },
          { key: 'is_active', type: 'boolean', label: t('gamification.boards.fields.active') },
        ]}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>{t('gamification.boards.new')}</Button>}
        rowActions={(r) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setDialog(r) },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, confirm: { destructive: true, description: r.name, consequence: t('gamification.boards.deleteConsequence') }, onClick: () => remove(r) },
        ]}
        onRowClick={(r) => setDialog(r)}
        emptyState={{ icon: <LeaderboardRoundedIcon />, title: t('gamification.boards.empty'), description: t('gamification.boards.emptyText'), action: { label: t('gamification.boards.new'), onClick: () => setDialog({}) } }}
      />
      <CrudDialog
        open={Boolean(dialog)}
        row={dialog?.id ? dialog : null}
        title={dialog?.id ? t('gamification.boards.edit') : t('gamification.boards.new')}
        api={leaderboardConfigApi}
        toDefaults={(row) => ({ name: translationsOf(row, 'name'), metric: row?.metric || 'points', period: row?.period || 'week', is_active: row ? Boolean(row.is_active) : true, sort_order: row?.sort_order ?? 0 })}
        toPayload={(v) => ({ name: cleanTranslatable(v.name), metric: v.metric, period: v.period, is_active: v.is_active, sort_order: v.sort_order ?? 0 })}
        onClose={() => setDialog(null)}
        onSaved={() => (setDialog(null), refresh(QK))}
      >
        {({ control }) => (
          <Stack spacing={2}>
            <FormTranslatableField name="name" control={control} label={t('gamification.boards.fields.name')} />
            <Stack direction="row" spacing={2}>
              <FormSelect name="metric" control={control} required label={t('gamification.boards.fields.metric')} options={metricOpts} />
              <FormSelect name="period" control={control} required label={t('gamification.boards.fields.period')} options={periodOpts} />
            </Stack>
            <FormNumberField name="sort_order" control={control} min={0} step={1} label={t('gamification.boards.fields.order')} />
            <FormSwitch name="is_active" control={control} label={t('gamification.boards.fields.active')} />
          </Stack>
        )}
      </CrudDialog>
    </>
  )
}
