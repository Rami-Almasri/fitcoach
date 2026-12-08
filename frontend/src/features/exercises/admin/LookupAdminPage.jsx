import { useState } from 'react'
import { Button, Stack } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import { useTranslation } from 'react-i18next'
import { DataTable, PageHeader, StatusChip } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import { LookupDialog, ReorderButton, ReorderDialog, TrashedToggle, useLookupRefresh } from './lookups'
import { ScopeBadge } from './shared'

export const ACTIVE_MAP = { active: { color: 'success', labelKey: 'exercises.lookups.active' }, inactive: { color: 'default', labelKey: 'exercises.lookups.inactive' }, deleted: { color: 'error', labelKey: 'exercises.lookups.deleted' } }
export const activeStatus = (r) => (r.deleted_at ? 'deleted' : r.is_active ? 'active' : 'inactive')

/** Shared row actions for lookup rows. */
export function useLookupRowActions({ api, queryKey, onEdit }) {
  const { t } = useTranslation()
  const toast = useToast()
  const refresh = useLookupRefresh(queryKey)
  return (r) => [
    { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => onEdit(r), hidden: r.can_edit === false || Boolean(r.deleted_at) },
    { key: 'restore', label: t('common.restore'), icon: <RestoreRoundedIcon fontSize="small" />, onClick: async () => (await api.restore(r.id), toast.success(t('exercises.lookups.restored')), refresh()), hidden: r.can_edit === false || !r.deleted_at },
    {
      key: 'delete',
      label: t('common.delete'),
      color: 'error',
      divider: true,
      icon: <DeleteOutlineRoundedIcon fontSize="small" />,
      confirm: { destructive: true, title: t('common.delete'), description: r.name },
      onClick: async () => (await api.remove(r.id), toast.success(t('exercises.lookups.deleted')), refresh()),
      hidden: r.can_edit === false || Boolean(r.deleted_at),
    },
  ]
}

/**
 * Generic DataTable + dialog CRUD page for categories and movement patterns.
 * @param {{ kind: 'categories'|'patterns', api, columns: object[], emptyIcon?: React.ReactNode }} props
 */
export default function LookupAdminPage({ kind, api, columns, emptyIcon, headerExtra }) {
  const { t } = useTranslation()
  const queryKey = ['admin', 'lookups', kind]
  const refresh = useLookupRefresh(queryKey)
  const [dialog, setDialog] = useState(null) // null | {} | row
  const [reorder, setReorder] = useState(false)
  const [trashed, setTrashed] = useState(false)
  const rowActions = useLookupRowActions({ api, queryKey, onEdit: setDialog })

  return (
    <>
      <PageHeader
        title={t(`exercises.lookups.${kind}.title`)}
        subtitle={t(`exercises.lookups.${kind}.subtitle`)}
        actions={
          <>
            {headerExtra}
            <ReorderButton onClick={() => setReorder(true)} />
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({})}>
              {t(`exercises.lookups.${kind}.new`)}
            </Button>
          </>
        }
      />
      <DataTable
        queryKey={queryKey}
        fetcher={api.list}
        defaultSort="sort_order"
        extraParams={trashed ? { trashed: 1 } : undefined}
        columns={[
          ...columns,
          { field: 'is_active', headerName: t('common.status'), render: (r) => <StatusChip status={activeStatus(r)} map={ACTIVE_MAP} /> },
          { field: 'is_global', key: 'scope', headerName: t('exercises.admin.scope'), hideOnMobile: true, render: (r) => <ScopeBadge row={r} /> },
        ]}
        filters={[
          { key: 'is_active', type: 'boolean', label: t('exercises.lookups.fields.active') },
          { key: 'is_global', type: 'select', label: t('exercises.facets.scope'), options: [{ value: '1', label: t('exercises.global') }, { value: '0', label: t('exercises.gym') }] },
        ]}
        toolbarActions={
          <Stack direction="row" spacing={1} alignItems="center">
            <TrashedToggle checked={trashed} onChange={setTrashed} />
          </Stack>
        }
        rowActions={rowActions}
        onRowClick={(r) => r.can_edit !== false && !r.deleted_at && setDialog(r)}
        emptyState={{ icon: emptyIcon, title: t(`exercises.lookups.${kind}.empty`), description: t(`exercises.lookups.${kind}.emptyText`), action: { label: t(`exercises.lookups.${kind}.new`), onClick: () => setDialog({}) } }}
      />
      <LookupDialog
        kind={kind}
        api={api}
        row={dialog}
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        onSaved={() => {
          setDialog(null)
          refresh()
        }}
      />
      <ReorderDialog open={reorder} onClose={() => setReorder(false)} api={api} queryKey={queryKey} title={t(`exercises.lookups.${kind}.title`)} />
    </>
  )
}
