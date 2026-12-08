import { useState } from 'react'
import { Alert, Button, Stack, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import { useTranslation } from 'react-i18next'
import { DataTable, StatusChip } from '../../../components'
import { FormNumberField, FormSelect, FormSwitch, FormTranslatableField } from '../../../components/form'
import useFormat from '../../../hooks/useFormat'
import { pointRulesApi } from '../api'
import { ScopeChip } from '../components/Medals'
import { ACTIVE_MAP, POINT_EVENTS, cleanTranslatable, eventKey, translationsOf } from '../lib/meta'
import CrudDialog, { useLibraryRefresh, useLibraryRemove } from './CrudDialog'

const QK = ['admin', 'gamification', 'point-rules']

/** Point rules admin tab. */
export default function PointRulesTab() {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const refresh = useLibraryRefresh()
  const remove = useLibraryRemove({ api: pointRulesApi, queryKey: QK })
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>{t('gamification.rules.note')}</Alert>
      <DataTable
        queryKey={QK}
        urlKey="rules"
        fetcher={pointRulesApi.list}
        defaultSort="event_key"
        searchable={false}
        columns={[
          {
            field: 'event_key',
            headerName: t('gamification.rules.fields.event'),
            sortable: true,
            primary: true,
            render: (r) => (
              <Stack>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.name || t(eventKey(r.event_key))}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{r.event_key}</Typography>
              </Stack>
            ),
          },
          { field: 'points', headerName: t('gamification.rules.fields.points'), sortable: true, align: 'right', render: (r) => <Typography variant="body2" className="fc-num" sx={{ fontWeight: 800, color: r.points < 0 ? 'error.main' : 'success.main' }}>{r.points > 0 ? '+' : ''}{formatNumber(r.points)}</Typography> },
          { field: 'xp', headerName: t('gamification.rules.fields.xp'), align: 'right', render: (r) => <span className="fc-num">{formatNumber(r.xp)}</span> },
          { field: 'daily_cap', headerName: t('gamification.rules.fields.dailyCap'), hideOnMobile: true, render: (r) => (r.daily_cap ? t('gamification.rules.perDay', { n: formatNumber(r.daily_cap) }) : t('gamification.rules.noCap')) },
          { field: 'is_active', headerName: t('common.status'), render: (r) => <StatusChip status={r.is_active ? 'active' : 'inactive'} map={ACTIVE_MAP} /> },
          { field: 'scope', headerName: '', hideOnMobile: true, render: (r) => <ScopeChip row={r} t={t} /> },
        ]}
        filters={[
          { key: 'event_key', type: 'select', label: t('gamification.rules.fields.event'), options: POINT_EVENTS.map((e) => ({ value: e, label: t(eventKey(e)) })) },
          { key: 'is_active', type: 'boolean', label: t('gamification.rules.fields.active') },
        ]}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>{t('gamification.rules.new')}</Button>}
        rowActions={(r) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setDialog(r), hidden: r.editable === false },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, hidden: r.editable === false, confirm: { destructive: true, description: r.name || r.event_key, consequence: t('gamification.rules.deleteConsequence') }, onClick: () => remove(r) },
        ]}
        onRowClick={(r) => r.editable !== false && setDialog(r)}
        emptyState={{ icon: <StarsRoundedIcon />, title: t('gamification.rules.empty'), description: t('gamification.rules.emptyText'), action: { label: t('gamification.rules.new'), onClick: () => setDialog({}) } }}
      />
      <CrudDialog
        open={Boolean(dialog)}
        row={dialog?.id ? dialog : null}
        title={dialog?.id ? t('gamification.rules.edit') : t('gamification.rules.new')}
        api={pointRulesApi}
        toDefaults={(row) => ({ event_key: row?.event_key || 'workout.completed', name: translationsOf(row, 'name'), points: row?.points ?? 10, xp: row?.xp ?? 100, daily_cap: row?.daily_cap ?? null, is_active: row ? Boolean(row.is_active) : true })}
        toPayload={(v) => ({ event_key: v.event_key, name: cleanTranslatable(v.name), points: v.points ?? 0, xp: v.xp ?? 0, daily_cap: v.daily_cap || null, is_active: v.is_active })}
        onClose={() => setDialog(null)}
        onSaved={() => (setDialog(null), refresh(QK))}
      >
        {({ control }) => (
          <Stack spacing={2}>
            <FormSelect name="event_key" control={control} required label={t('gamification.rules.fields.event')} options={POINT_EVENTS.map((e) => ({ value: e, label: t(eventKey(e)) }))} />
            <FormTranslatableField name="name" control={control} label={t('gamification.rules.fields.name')} requiredLocales={[]} />
            <Stack direction="row" spacing={2}>
              <FormNumberField name="points" control={control} required step={1} label={t('gamification.rules.fields.points')} />
              <FormNumberField name="xp" control={control} required min={0} step={1} label={t('gamification.rules.fields.xp')} />
            </Stack>
            <FormNumberField name="daily_cap" control={control} min={1} step={1} label={t('gamification.rules.fields.dailyCap')} helperText={t('gamification.rules.capHelp')} />
            <FormSwitch name="is_active" control={control} label={t('gamification.rules.fields.active')} />
          </Stack>
        )}
      </CrudDialog>
    </>
  )
}
