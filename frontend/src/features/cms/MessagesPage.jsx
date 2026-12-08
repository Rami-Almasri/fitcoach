import { useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Link, Stack, Typography } from '@mui/material'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import MarkEmailReadRoundedIcon from '@mui/icons-material/MarkEmailReadRounded'
import MarkEmailUnreadRoundedIcon from '@mui/icons-material/MarkEmailUnreadRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import UnarchiveRoundedIcon from '@mui/icons-material/UnarchiveRounded'
import ReplyRoundedIcon from '@mui/icons-material/ReplyRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import InboxRoundedIcon from '@mui/icons-material/InboxRounded'
import { DataTable, PageHeader, StatusChip, UserAvatar } from '../../components'
import useFormat from '../../hooks/useFormat'
import { useToast } from '../../app/ToastProvider'
import { STATUS_MAP, messagesApi } from './api'
import CmsTabs from './components/CmsTabs'

const KEY = ['admin', 'cms', 'messages']

/** `/admin/contact-messages` — website contact form inbox (read / archive / delete). */
export default function MessagesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatDateTime, formatRelative } = useFormat()
  const [open, setOpen] = useState(null)
  const refresh = () => qc.invalidateQueries({ queryKey: KEY })
  const setStatus = useMutation({
    mutationFn: ({ id, status }) => messagesApi.setStatus(id, status),
    onSuccess: (m) => {
      refresh()
      setOpen((o) => (o && o.id === m?.id ? m : o))
    },
    onError: (e) => toast.error(e),
  })
  const remove = (id) =>
    messagesApi
      .remove(id)
      .then(() => {
        toast.success(t('cms.common.deleted'))
        setOpen(null)
        refresh()
      })
      .catch((e) => toast.error(e))
  const show = async (row) => {
    setOpen(row)
    try {
      const full = await messagesApi.get(row.id) // marks as read
      setOpen(full)
      if (row.status === 'new') refresh()
    } catch (e) {
      toast.error(e)
    }
  }
  const actionsFor = (row) => [
    { key: 'reply', label: t('cms.messages.reply'), icon: <ReplyRoundedIcon fontSize="small" />, onClick: () => window.open(`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.subject || ''}`)}`) },
    { key: 'read', label: t('cms.messages.markRead'), icon: <MarkEmailReadRoundedIcon fontSize="small" />, hidden: row.status !== 'new', onClick: () => setStatus.mutate({ id: row.id, status: 'read' }) },
    { key: 'unread', label: t('cms.messages.markNew'), icon: <MarkEmailUnreadRoundedIcon fontSize="small" />, hidden: row.status !== 'read', onClick: () => setStatus.mutate({ id: row.id, status: 'new' }) },
    { key: 'archive', label: t('cms.messages.archive'), icon: <ArchiveRoundedIcon fontSize="small" />, hidden: row.status === 'archived', onClick: () => setStatus.mutate({ id: row.id, status: 'archived' }) },
    { key: 'unarchive', label: t('cms.messages.unarchive'), icon: <UnarchiveRoundedIcon fontSize="small" />, hidden: row.status !== 'archived', onClick: () => setStatus.mutate({ id: row.id, status: 'read' }) },
    { key: 'delete', label: t('common.delete'), color: 'error', divider: true, icon: <DeleteOutlineRoundedIcon fontSize="small" />, confirm: { destructive: true, title: t('cms.messages.deleteConfirm'), description: row.email }, onClick: () => remove(row.id) },
  ]

  return (
    <>
      <PageHeader title={t('cms.messages.title')} subtitle={t('cms.messages.subtitle')}>
        <CmsTabs />
      </PageHeader>
      <DataTable
        queryKey={KEY}
        fetcher={messagesApi.list}
        defaultSort="-created_at"
        columns={[
          {
            field: 'name',
            headerName: t('cms.messages.from'),
            primary: true,
            render: (r) => <UserAvatar name={r.name} showName subtitle={r.email} sx={{ fontWeight: r.status === 'new' ? 700 : 400 }} />,
          },
          {
            field: 'subject',
            headerName: t('cms.messages.subject'),
            render: (r) => (
              <Box sx={{ maxWidth: 420 }}>
                <Typography variant="body2" sx={{ fontWeight: r.status === 'new' ? 700 : 500 }} noWrap>
                  {r.subject || t('cms.messages.noSubject')}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="p">
                  {r.message}
                </Typography>
              </Box>
            ),
          },
          { field: 'status', headerName: t('cms.common.status'), render: (r) => <StatusChip status={r.status} map={STATUS_MAP} /> },
          { field: 'created_at', headerName: t('cms.messages.received'), sortable: true, hideOnMobile: true, render: (r) => formatRelative(r.created_at) },
        ]}
        filters={[
          { key: 'status', type: 'select', label: t('cms.common.status'), options: ['new', 'read', 'archived'].map((v) => ({ value: v, label: t(`cms.statuses.${v}`) })) },
          { key: 'created_at', type: 'dateRange', label: t('cms.messages.received') },
        ]}
        rowActions={actionsFor}
        onRowClick={show}
        emptyState={{ icon: <InboxRoundedIcon />, title: t('cms.messages.empty'), description: t('cms.messages.emptyText') }}
      />
      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} maxWidth="sm" fullWidth>
        {open && (
          <>
            <DialogTitle>{open.subject || t('cms.messages.noSubject')}</DialogTitle>
            <DialogContent>
              <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap>
                <UserAvatar name={open.name} showName subtitle={<Link href={`mailto:${open.email}`}>{open.email}</Link>} />
                <Stack alignItems="flex-end" spacing={0.5}>
                  <StatusChip status={open.status} map={STATUS_MAP} />
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(open.created_at)}
                  </Typography>
                </Stack>
              </Stack>
              {open.phone && (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <Link href={`tel:${open.phone}`} dir="ltr">
                    {open.phone}
                  </Link>
                </Typography>
              )}
              <Divider sx={{ my: 2 }} />
              <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{open.message}</Typography>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
              <Button color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={() => remove(open.id)}>
                {t('common.delete')}
              </Button>
              <Box sx={{ flex: 1 }} />
              {open.status !== 'archived' ? (
                <Button startIcon={<ArchiveRoundedIcon />} onClick={() => setStatus.mutate({ id: open.id, status: 'archived' })}>
                  {t('cms.messages.archive')}
                </Button>
              ) : (
                <Button startIcon={<UnarchiveRoundedIcon />} onClick={() => setStatus.mutate({ id: open.id, status: 'read' })}>
                  {t('cms.messages.unarchive')}
                </Button>
              )}
              <Button variant="contained" startIcon={<ReplyRoundedIcon />} component="a" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject || ''}`)}`}>
                {t('cms.messages.reply')}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  )
}
