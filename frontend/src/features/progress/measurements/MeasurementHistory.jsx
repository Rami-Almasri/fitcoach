import { useMemo, useState } from 'react'
import { Button } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import DataTable from '../../../components/table/DataTable'
import { useConfirm } from '../../../app/ConfirmProvider'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { measurementsApi } from '../api'
import LogMeasurementDialog from './LogMeasurementDialog'
import useMeasurementTypes from './useMeasurementTypes'
import '../i18n'

/** History table with log/edit/delete. `canManage=false` hides mutations (coach read-only). */
export default function MeasurementHistory({ base, canManage = true }) {
  const { t } = useTranslation()
  const { formatDate, formatNumber } = useFormat()
  const confirm = useConfirm()
  const toast = useToast()
  const qc = useQueryClient()
  const api = useMemo(() => measurementsApi(base), [base])
  const types = useMeasurementTypes()
  const [dialog, setDialog] = useState({ open: false, row: null })

  const remove = async (row) => {
    if (!(await confirm({ title: t('progress.measurements.deleteTitle'), description: `${row.type?.name} · ${row.display_value} ${row.display_unit}`, destructive: true }))) return
    try {
      await api.remove(row.id)
      toast.success(t('progress.measurements.deleted'))
      qc.invalidateQueries({ queryKey: ['progress', 'measurements'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    } catch (e) { toast.error(e) }
  }

  const logButton = canManage && <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, row: null })}>{t('progress.measurements.log')}</Button>

  return (
    <>
      <DataTable
        queryKey={['progress', 'measurements', base, 'history']}
        fetcher={api.list}
        defaultSort="-measured_at"
        urlKey="m"
        columns={[
          { field: 'measured_at', headerName: t('progress.measurements.date'), sortable: true, render: (r) => formatDate(r.measured_at) },
          { field: 'type', headerName: t('progress.measurements.type'), primary: true, render: (r) => r.type?.name },
          { field: 'value', headerName: t('progress.measurements.value'), sortable: true, render: (r) => `${formatNumber(r.display_value, { maximumFractionDigits: 1 })} ${r.display_unit || ''}` },
          { field: 'note', headerName: t('progress.measurements.note'), hideOnMobile: true, render: (r) => r.note || '—' },
          { field: 'recorded_by', headerName: t('progress.measurements.recordedBy'), hideOnMobile: true, render: (r) => r.recorded_by?.name || '—' },
        ]}
        filters={[
          { key: 'measurement_type_id', type: 'select', label: t('progress.measurements.type'), options: (types.data || []).map((x) => ({ value: x.id, label: x.name })) },
          { key: 'measured_at', type: 'dateRange', label: t('progress.measurements.date') },
        ]}
        rowActions={canManage ? (row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => setDialog({ open: true, row }) },
          { key: 'delete', label: t('common.delete'), icon: <DeleteRoundedIcon fontSize="small" />, color: 'error', divider: true, onClick: () => remove(row) },
        ] : undefined}
        toolbarActions={logButton}
        emptyState={{ title: t('progress.measurements.emptyTitle'), description: t('progress.measurements.emptyText'), action: canManage ? { label: t('progress.measurements.log'), onClick: () => setDialog({ open: true, row: null }) } : undefined }}
      />
      {canManage && <LogMeasurementDialog open={dialog.open} editing={dialog.row} api={api} onClose={() => setDialog({ open: false, row: null })} />}
    </>
  )
}
