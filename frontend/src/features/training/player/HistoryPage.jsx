import { useState } from 'react'
import { Box, ButtonBase, Pagination, Stack, ToggleButton, ToggleButtonGroup, Typography, alpha, useTheme } from '@mui/material'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi } from '../api'
import { STATUS_COLORS, clock, useWeightUnit } from '../units'
import { statusMap } from './WorkoutsPage'
import '../i18n'

const FILTERS = ['all', 'completed', 'partial', 'missed', 'skipped']

/** Player workout history: 12-week consistency heatmap + filterable session list. */
export default function HistoryPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const params = { page, per_page: 15, ...(status !== 'all' ? { filter: { status } } : {}), ...(status !== 'all' ? { status } : {}) }
  const q = useQuery({ queryKey: ['player', 'history', status, page], queryFn: () => playerTrainingApi.history(params), placeholderData: keepPreviousData })
  const heatQ = useQuery({
    queryKey: ['player', 'history', 'heatmap'],
    queryFn: () => playerTrainingApi.schedule({ from: dayjs().subtract(83, 'day').format('YYYY-MM-DD'), to: dayjs().format('YYYY-MM-DD') }),
  })

  return (
    <Stack spacing={3}>
      <PageHeader title={t('training.history')} />
      <SectionCard title={t('training.last12Weeks')}>
        <Heatmap query={heatQ} />
      </SectionCard>
      <SectionCard
        flush
        title={t('training.recentSessions')}
        action={
          <ToggleButtonGroup size="small" exclusive value={status} onChange={(_, v) => { if (v) { setStatus(v); setPage(1) } }}>
            {FILTERS.map((f) => (
              <ToggleButton key={f} value={f} sx={{ px: 1.25 }}>{f === 'all' ? t('common.all', { defaultValue: 'All' }) : t(`training.status.${f}`)}</ToggleButton>
            ))}
          </ToggleButtonGroup>
        }
      >
        {q.isLoading ? (
          <Box sx={{ p: 2 }}><CardsSkeleton count={4} height={64} /></Box>
        ) : q.isError ? (
          <ErrorState compact error={q.error} onRetry={q.refetch} />
        ) : (q.data?.data || []).length === 0 ? (
          <EmptyState compact title={t('training.noHistory')} description={t('training.noHistoryText')} />
        ) : (
          <>
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
              {q.data.data.map((row) => <HistoryRow key={row.id} row={row} />)}
            </Stack>
            {q.data.meta?.last_page > 1 && (
              <Stack alignItems="center" sx={{ py: 2 }}>
                <Pagination count={q.data.meta.last_page} page={page} onChange={(_, p) => setPage(p)} />
              </Stack>
            )}
          </>
        )}
      </SectionCard>
    </Stack>
  )
}

function HistoryRow({ row }) {
  const navigate = useNavigate()
  const w = useWeightUnit()
  const { formatDate } = useFormat()
  const log = row.completed_log
  const target = log ? `/player/workouts/logs/${log.id}` : row.status === 'scheduled' ? `/player/workout/${row.id}` : null
  return (
    <ButtonBase disabled={!target} onClick={() => target && navigate(target)} sx={{ display: 'flex', px: 2.5, py: 1.75, textAlign: 'start', justifyContent: 'flex-start', '&:hover': { bgcolor: 'action.hover' } }}>
      <Box sx={{ width: 52, flexShrink: 0, textAlign: 'center', marginInlineEnd: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>{formatDate(row.scheduled_date, { month: 'short' })}</Typography>
        <Typography variant="stat" sx={{ fontSize: '1.5rem', display: 'block' }}>{dayjs(row.scheduled_date).date()}</Typography>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={700} noWrap>{row.workout?.name}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap display="block">
          {[row.program?.name, log?.duration_seconds ? clock(log.duration_seconds) : null, log?.total_volume_kg ? w.fmtVolume(log.total_volume_kg) : null].filter(Boolean).join(' · ')}
        </Typography>
      </Box>
      <StatusChip status={row.status} map={statusMap} />
    </ButtonBase>
  )
}

function Heatmap({ query }) {
  const theme = useTheme()
  const { formatDate } = useFormat()
  const { t } = useTranslation()
  if (query.isError) return <ErrorState compact error={query.error} onRetry={query.refetch} />
  const items = query.data?.items || []
  const byDate = {}
  items.forEach((i) => {
    byDate[i.scheduled_date] = i.status
  })
  const end = dayjs()
  const start = end.subtract(83, 'day').startOf('week')
  const weeks = []
  for (let d = start; d.isBefore(end) || d.isSame(end, 'day'); d = d.add(7, 'day')) weeks.push(d)
  const color = (status) => {
    if (!status) return alpha(theme.palette.text.primary, 0.06)
    const c = theme.palette[STATUS_COLORS[status]]?.main
    return status === 'scheduled' ? alpha(theme.palette.info.main, 0.35) : c || theme.palette.primary.main
  }
  return (
    <Box sx={{ overflowX: 'auto', opacity: query.isLoading ? 0.4 : 1 }}>
      <Stack direction="row" spacing={0.6} sx={{ minWidth: 'max-content' }} dir="ltr">
        {weeks.map((wk) => (
          <Stack key={wk.format('YYYY-MM-DD')} spacing={0.6}>
            {Array.from({ length: 7 }, (_, i) => {
              const d = wk.add(i, 'day')
              const key = d.format('YYYY-MM-DD')
              const s = byDate[key]
              return (
                <Box
                  key={key}
                  title={`${formatDate(d)}${s ? ` · ${t(`training.status.${s}`)}` : ''}`}
                  sx={{ width: 16, height: 16, borderRadius: 1, bgcolor: d.isAfter(end, 'day') ? 'transparent' : color(s), outline: d.isSame(end, 'day') ? `2px solid ${theme.palette.primary.main}` : 'none' }}
                />
              )
            })}
          </Stack>
        ))}
      </Stack>
      <Stack direction="row" spacing={2} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
        {['completed', 'partial', 'missed', 'scheduled'].map((s) => (
          <Stack key={s} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: color(s) }} />
            <Typography variant="caption" color="text.secondary">{t(`training.status.${s}`)}</Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  )
}
