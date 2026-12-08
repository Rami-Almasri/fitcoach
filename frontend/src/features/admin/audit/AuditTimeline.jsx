import { Box, Button, Stack, Typography } from '@mui/material'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import Timeline from '../../../components/display/Timeline'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { TableSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { actionColor, useActionLabel } from '../shared/ui'

/** Maps an audit log row to a Timeline item. */
export function useAuditItem() {
  const { t } = useTranslation()
  const label = useActionLabel()
  const { formatRelative, formatDateTime } = useFormat()
  return (log) => ({
    id: log.id,
    title: label(log.action),
    color: actionColor(log.action),
    description: (
      <Stack direction="row" spacing={0.75} alignItems="center" component="span" flexWrap="wrap" useFlexGap>
        <span>{log.user?.name || t('admin.audit.system')}</span>
        {log.changed_fields?.length > 0 && <span>· {log.changed_fields.slice(0, 4).join(', ')}{log.changed_fields.length > 4 ? '…' : ''}</span>}
      </Stack>
    ),
    time: <span title={formatDateTime(log.created_at)}>{formatRelative(log.created_at)}</span>,
  })
}

/**
 * Paginated "load more" activity timeline over any audit-log list fetcher.
 * @param {{ queryKey: unknown[], fetcher: (params) => Promise<{data, meta}>, perPage?: number, dense?: boolean }} props
 */
export default function AuditTimeline({ queryKey, fetcher, perPage = 15, dense = false }) {
  const { t } = useTranslation()
  const toItem = useAuditItem()
  const q = useInfiniteQuery({
    queryKey: [...queryKey, 'infinite'],
    queryFn: ({ pageParam = 1 }) => fetcher({ page: pageParam, per_page: perPage, sort: '-created_at' }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last?.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })
  if (q.isLoading) return <TableSkeleton rows={5} columns={2} />
  if (q.isError) return <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
  const rows = q.data.pages.flatMap((p) => p.data || [])
  if (!rows.length) return <EmptyState compact icon={<HistoryRoundedIcon />} title={t('admin.audit.emptyTitle')} description={t('admin.audit.emptyActivity')} />
  return (
    <Box>
      <Timeline dense={dense} items={rows.map(toItem)} />
      {q.hasNextPage && (
        <Stack alignItems="center" sx={{ mt: 1 }}>
          <Button size="small" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
            {q.isFetchingNextPage ? t('common.loading') : t('admin.common.loadMore')}
          </Button>
        </Stack>
      )}
      {!q.hasNextPage && rows.length > perPage && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
          {t('admin.common.endOfList')}
        </Typography>
      )}
    </Box>
  )
}
