import { useState } from 'react'
import { Box, Chip, Divider, Drawer, IconButton, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography, alpha, useTheme } from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../app/AuthProvider'
import DataTable from '../../../components/table/DataTable'
import UserAvatar from '../../../components/display/UserAvatar'
import KeyValueList from '../../../components/display/KeyValueList'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import ErrorState from '../../../components/feedback/ErrorState'
import { flipInRtl } from '../../../components/rtl'
import useFormat from '../../../hooks/useFormat'
import { AdminPageHeader, actionColor, useActionLabel } from '../shared/ui'
import { auditApi, gymsApi, usersApi } from '../api'

const show = (v) => {
  if (v === undefined) return <Typography component="span" variant="caption" color="text.disabled">—</Typography>
  if (v === null) return <Typography component="span" variant="caption" color="text.disabled">null</Typography>
  if (typeof v === 'object') return <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{JSON.stringify(v, null, 2)}</Box>
  return String(v)
}

export function DiffView({ oldValues, newValues }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const keys = Array.from(new Set([...Object.keys(oldValues || {}), ...Object.keys(newValues || {})]))
  if (!keys.length) return <Typography variant="body2" color="text.secondary">{t('admin.audit.noChanges')}</Typography>
  const red = alpha(theme.palette.error.main, 0.1)
  const green = alpha(theme.palette.success.main, 0.1)
  return (
    <Table size="small" sx={{ '& td, & th': { borderColor: theme.fc.border, verticalAlign: 'top' } }}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '28%' }}>{t('admin.audit.field')}</TableCell>
          <TableCell>{t('admin.audit.old')}</TableCell>
          <TableCell sx={{ width: 24, px: 0 }} />
          <TableCell>{t('admin.audit.new')}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {keys.map((k) => {
          const o = oldValues?.[k]
          const n = newValues?.[k]
          return (
            <TableRow key={k}>
              <TableCell sx={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, fontWeight: 600 }}>{k}</TableCell>
              <TableCell sx={{ bgcolor: o !== undefined ? red : 'transparent', textDecoration: o !== undefined && n !== undefined ? 'line-through' : 'none', textDecorationColor: alpha(theme.palette.error.main, 0.5), fontSize: 13 }}>{show(o)}</TableCell>
              <TableCell sx={{ px: 0 }}><ArrowForwardRoundedIcon sx={{ fontSize: 14, color: 'text.disabled', ...flipInRtl }} /></TableCell>
              <TableCell sx={{ bgcolor: n !== undefined ? green : 'transparent', fontSize: 13 }}>{show(n)}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function DetailDrawer({ id, onClose }) {
  const { t } = useTranslation()
  const label = useActionLabel()
  const { formatDateTime } = useFormat()
  const q = useQuery({ queryKey: ['admin', 'audit-logs', 'detail', id], queryFn: () => auditApi.get(id), enabled: Boolean(id) })
  const log = q.data
  return (
    <Drawer anchor="right" open={Boolean(id)} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 560 }, p: 2.5 } }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h4" sx={{ flex: 1 }}>{t('admin.audit.detail')}</Typography>
        <IconButton onClick={onClose} aria-label={t('common.close')}><CloseRoundedIcon /></IconButton>
      </Stack>
      {q.isLoading && <DetailSkeleton />}
      {q.isError && <ErrorState compact error={q.error} onRetry={() => q.refetch()} />}
      {log && (
        <Stack spacing={2.5}>
          <Box>
            <Chip label={label(log.action)} color={actionColor(log.action)} sx={{ fontWeight: 700 }} />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontFamily: 'ui-monospace, monospace' }}>{log.action}</Typography>
          </Box>
          <KeyValueList
            dense
            items={[
              { label: t('admin.audit.when'), value: formatDateTime(log.created_at) },
              { label: t('admin.audit.user'), value: log.user ? <UserAvatar user={log.user} size={24} showName subtitle={log.user.email} /> : t('admin.audit.system') },
              { label: t('admin.audit.entity'), value: log.auditable_type ? `${log.auditable_type} #${log.auditable_id}` : null },
              { label: t('admin.audit.ip'), value: log.ip_address },
              { label: t('admin.audit.userAgent'), value: log.user_agent ? <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{log.user_agent}</Typography> : null },
            ]}
          />
          <Divider />
          <Box>
            <Typography variant="h6" sx={{ mb: 1 }}>{t('admin.audit.changes')}</Typography>
            <DiffView oldValues={log.old_values} newValues={log.new_values} />
          </Box>
          {log.meta && Object.keys(log.meta).length > 0 && (
            <Box>
              <Typography variant="h6" sx={{ mb: 1 }}>{t('admin.audit.meta')}</Typography>
              <Box component="pre" dir="ltr" sx={{ m: 0, p: 1.5, borderRadius: 2, bgcolor: 'action.hover', fontSize: 12, overflowX: 'auto' }}>{JSON.stringify(log.meta, null, 2)}</Box>
            </Box>
          )}
        </Stack>
      )}
    </Drawer>
  )
}

export default function AuditLogsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const label = useActionLabel()
  const { formatDateTime, formatRelative } = useFormat()
  const [openId, setOpenId] = useState(null)
  return (
    <Box>
      <AdminPageHeader title={t('nav.auditLogs')} subtitle={t('admin.audit.subtitle')} />
      <DataTable
        queryKey={['admin', 'audit-logs']}
        fetcher={auditApi.list}
        defaultSort="-created_at"
        searchPlaceholder={t('admin.audit.search')}
        columns={[
          { field: 'created_at', headerName: t('admin.audit.when'), sortable: true, render: (r) => <Box><Typography variant="body2">{formatRelative(r.created_at)}</Typography><Typography variant="caption" color="text.secondary">{formatDateTime(r.created_at)}</Typography></Box> },
          { field: 'user', headerName: t('admin.audit.user'), primary: true, render: (r) => (r.user ? <UserAvatar user={r.user} size={28} showName subtitle={r.user.email} /> : <Typography variant="body2" color="text.secondary">{t('admin.audit.system')}</Typography>) },
          { field: 'action', headerName: t('admin.audit.action'), render: (r) => <Chip size="small" color={actionColor(r.action)} variant="outlined" label={label(r.action)} title={r.action} /> },
          { field: 'auditable_type', headerName: t('admin.audit.entity'), hideOnMobile: true, render: (r) => (r.auditable_type ? <Typography variant="body2" sx={{ fontFamily: 'ui-monospace, monospace', fontSize: 12 }}>{r.auditable_type}#{r.auditable_id}</Typography> : '—') },
          { field: 'changed_fields', headerName: t('admin.audit.changes'), hideOnMobile: true, render: (r) => (r.changed_fields?.length ? <Typography variant="caption" color="text.secondary">{r.changed_fields.slice(0, 3).join(', ')}{r.changed_fields.length > 3 ? ` +${r.changed_fields.length - 3}` : ''}</Typography> : '—') },
          { field: 'ip_address', headerName: t('admin.audit.ip'), hideOnMobile: true, render: (r) => <Typography variant="caption" sx={{ fontFamily: 'ui-monospace, monospace' }}>{r.ip_address || '—'}</Typography> },
        ]}
        filters={[
          { key: 'action', type: 'text', label: t('admin.audit.actionFilter') },
          { key: 'user_id', type: 'asyncSelect', label: t('admin.audit.user'), fetcher: (s) => usersApi.list({ search: s, per_page: 20 }) },
          { key: 'auditable_type', type: 'text', label: t('admin.audit.entityType') },
          ...(user?.is_super_admin ? [{ key: 'gym_id', type: 'asyncSelect', label: t('admin.users.gym'), fetcher: (s) => gymsApi.list({ search: s, per_page: 20 }) }] : []),
          { key: 'created_at', type: 'dateRange', label: t('admin.audit.when') },
        ]}
        onRowClick={(r) => setOpenId(r.id)}
        emptyState={{ title: t('admin.audit.emptyTitle'), description: t('admin.audit.emptyText') }}
      />
      <DetailDrawer id={openId} onClose={() => setOpenId(null)} />
    </Box>
  )
}
