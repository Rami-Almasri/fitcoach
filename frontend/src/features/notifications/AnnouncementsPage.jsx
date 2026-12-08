import { Button, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded'
import { useQueryClient } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePortal } from '../../app/AuthProvider'
import { useConfirm } from '../../app/ConfirmProvider'
import { useToast } from '../../app/ToastProvider'
import { DataTable, PageHeader, StatusChip } from '../../components'
import useFormat from '../../hooks/useFormat'
import { announcementsApi } from './api'

export const ANNOUNCEMENT_STATUS = { draft: { color: 'default' }, scheduled: { color: 'info' }, sending: { color: 'warning' }, sent: { color: 'success' } }

export default function AnnouncementsPage() {
  const { t } = useTranslation()
  const { current } = usePortal()
  const base = `/${current}/announcements`
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const qc = useQueryClient()
  const { formatDateTime, formatNumber } = useFormat()
  const refresh = () => qc.invalidateQueries({ queryKey: ['announcements'] })

  const send = async (row) => {
    if (!(await confirm({ title: t('notifications.ann.sendTitle'), description: row.title, consequence: t('notifications.ann.sendConsequence'), confirmText: t('notifications.ann.sendNow') }))) return
    try { await announcementsApi.send(row.id); toast.success(t('notifications.ann.queued')); refresh() } catch (e) { toast.error(e) }
  }
  const remove = async (row) => { try { await announcementsApi.remove(row.id); toast.success(t('notifications.ann.deleted')); refresh() } catch (e) { toast.error(e) } }

  return (
    <>
      <PageHeader title={t('notifications.ann.title')} subtitle={t('notifications.ann.subtitle')} />
      <DataTable
        queryKey={['announcements']}
        fetcher={announcementsApi.list}
        defaultSort="-created_at"
        columns={[
          { field: 'title', headerName: t('notifications.ann.titleField'), primary: true, render: (r) => <Typography sx={{ fontWeight: 700 }}>{r.title}</Typography> },
          { field: 'status', headerName: t('common.status'), render: (r) => <StatusChip status={r.status} map={ANNOUNCEMENT_STATUS} label={t(`notifications.ann.status.${r.status}`)} /> },
          { field: 'audience', headerName: t('notifications.ann.audience'), hideOnMobile: true, render: (r) => (r.audience === 'role' && r.role_name ? `${t('notifications.ann.aud.role')}: ${r.role_name}` : t(`notifications.ann.aud.${r.audience}`)) },
          { field: 'when', headerName: t('notifications.ann.when'), hideOnMobile: true, render: (r) => (r.sent_at ? formatDateTime(r.sent_at) : r.scheduled_at ? formatDateTime(r.scheduled_at) : '—') },
          { field: 'recipients_count', headerName: t('notifications.ann.recipients'), hideOnMobile: true, render: (r) => (r.recipients_count != null ? formatNumber(r.recipients_count) : '—') },
          { field: 'author', headerName: t('notifications.ann.author'), hideOnMobile: true, render: (r) => r.author?.name || '—' },
        ]}
        filters={[{ key: 'status', type: 'select', label: t('common.status'), options: Object.keys(ANNOUNCEMENT_STATUS).map((v) => ({ value: v, label: t(`notifications.ann.status.${v}`) })) }]}
        rowActions={(row) => [
          { key: 'edit', label: t('common.edit'), icon: <EditRoundedIcon fontSize="small" />, onClick: () => navigate(`${base}/${row.id}`), hidden: !row.editable },
          { key: 'send', label: t('notifications.ann.sendNow'), icon: <SendRoundedIcon fontSize="small" />, onClick: () => send(row), hidden: !row.editable },
          { key: 'delete', label: t('common.delete'), color: 'error', divider: true, hidden: !row.editable, confirm: { destructive: true, description: row.title }, onClick: () => remove(row) },
        ]}
        onRowClick={(row) => row.editable && navigate(`${base}/${row.id}`)}
        toolbarActions={<Button variant="contained" startIcon={<AddRoundedIcon />} component={RouterLink} to={`${base}/new`}>{t('notifications.ann.new')}</Button>}
        emptyState={{ icon: <CampaignRoundedIcon />, title: t('notifications.ann.empty'), description: t('notifications.ann.emptyText'), action: { label: t('notifications.ann.new'), component: RouterLink, to: `${base}/new` } }}
      />
    </>
  )
}
