import { Box, Button, Chip, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import StatusChip from '../../../components/display/StatusChip'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { flipInRtl } from '../../../components/rtl'
import useFormat from '../../../hooks/useFormat'
import { playerCheckInsApi } from '../api'
import { CHECKIN_STATUS } from './statuses'
import '../i18n'

function Row({ c, pending }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { formatDate, formatRelative } = useFormat()
  const overdue = c.status === 'overdue'
  return (
    <Box component={RouterLink} to={String(c.id)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, borderRadius: 4, textDecoration: 'none', color: 'text.primary', border: `1px solid ${overdue ? alpha(theme.palette.error.main, 0.5) : theme.fc.border}`, bgcolor: pending ? alpha(theme.fc.brand.primary, 0.05) : 'background.paper', '&:hover': { borderColor: theme.fc.borderStrong }, '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>{c.form?.name}</Typography>
        <Typography variant="caption" color="text.secondary">
          {pending ? t('progress.checkins.dueOn', { date: formatDate(c.due_at, { dateStyle: 'medium' }) }) : c.submitted_at ? t('progress.checkins.submittedAgo', { when: formatRelative(c.submitted_at) }) : formatDate(c.due_at, { dateStyle: 'medium' })}
        </Typography>
      </Box>
      {c.coach_feedback && <Chip size="small" color="success" variant="outlined" label={t('progress.checkins.hasFeedback')} />}
      {pending ? <Button size="small" variant="contained" tabIndex={-1}>{t('progress.checkins.fill')}</Button> : <StatusChip status={c.status} map={CHECKIN_STATUS} />}
      <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary', ...flipInRtl }} />
    </Box>
  )
}

/** Player check-ins: pending first, then history with streak. */
export default function PlayerCheckInsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'history' ? 'history' : 'pending'
  const pending = useQuery({ queryKey: ['progress', 'my-checkins', 'pending'], queryFn: () => playerCheckInsApi.list({ scope: 'pending', per_page: 50 }) })
  const history = useQuery({ queryKey: ['progress', 'my-checkins', 'history'], queryFn: () => playerCheckInsApi.list({ scope: 'history', per_page: 50 }) })
  const active = tab === 'pending' ? pending : history
  const rows = active.data?.data || []
  const streak = history.data?.streak ?? pending.data?.streak
  const streakCount = typeof streak === 'object' && streak ? streak.current ?? streak.count : streak
  return (
    <Stack spacing={3}>
      <PageHeader title={t('progress.checkins.myTitle')} subtitle={t('progress.checkins.mySubtitle')}
        actions={streakCount > 0 && <Chip icon={<LocalFireDepartmentRoundedIcon />} color="warning" label={t('progress.checkins.streak', { count: streakCount })} />} />
      <Tabs value={tab} onChange={(_, v) => setParams({ tab: v }, { replace: true })} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="pending" label={`${t('progress.checkins.pending')}${pending.data ? ` (${pending.data.data.length})` : ''}`} />
        <Tab value="history" label={t('progress.checkins.history')} />
      </Tabs>
      {active.isLoading ? <CardsSkeleton count={3} /> : active.isError ? <ErrorState error={active.error} onRetry={() => active.refetch()} /> : rows.length === 0 ? (
        <SectionCard variant="sunken"><EmptyState icon={<FactCheckRoundedIcon />} title={t(tab === 'pending' ? 'progress.checkins.noPending' : 'progress.checkins.noHistory')} description={t(tab === 'pending' ? 'progress.checkins.noPendingText' : 'progress.checkins.noHistoryText')} /></SectionCard>
      ) : (
        <Stack spacing={1.25}>{rows.map((c) => <Row key={c.id} c={c} pending={tab === 'pending'} />)}</Stack>
      )}
    </Stack>
  )
}
