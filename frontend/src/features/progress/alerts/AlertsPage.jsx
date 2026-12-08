import { useState } from 'react'
import { Button, Chip, Stack } from '@mui/material'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/display/PageHeader'
import SectionCard from '../../../components/display/SectionCard'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { useToast } from '../../../app/ToastProvider'
import { coachDashboardApi } from '../api'
import AlertRow from './AlertRow'
import { ALERT_SEVERITIES, ALERT_TYPES, SEVERITY_COLOR } from './alertUtils'
import '../i18n'

export default function AlertsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const qc = useQueryClient()
  const [type, setType] = useState('')
  const [severity, setSeverity] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const params = { per_page: 50, filter: { type: type || undefined, severity: severity || undefined } }
  const q = useQuery({ queryKey: ['progress', 'alerts', type, severity], queryFn: () => coachDashboardApi.alerts(params) })

  const refresh = async () => {
    setRefreshing(true)
    try {
      await coachDashboardApi.alerts({ ...params, refresh: 1 })
      await qc.invalidateQueries({ queryKey: ['progress', 'alerts'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'coach'] })
      toast.success(t('progress.alerts.refreshed'))
    } catch (e) {
      toast.error(e)
    } finally {
      setRefreshing(false)
    }
  }

  const summary = q.data?.summary
  const rows = q.data?.data || []
  const filtered = Boolean(type || severity)

  return (
    <Stack spacing={3}>
      <PageHeader
        title={t('progress.alerts.title')}
        subtitle={t('progress.alerts.subtitle')}
        actions={<Button variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={refresh} disabled={refreshing}>{t('progress.alerts.refresh')}</Button>}
      />
      <SectionCard>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" role="group" aria-label={t('progress.alerts.severity')}>
            <Chip label={`${t('progress.alerts.all')}${summary ? ` · ${summary.total}` : ''}`} color={!severity ? 'primary' : 'default'} variant={!severity ? 'filled' : 'outlined'} onClick={() => setSeverity('')} />
            {ALERT_SEVERITIES.map((s) => (
              <Chip key={s} label={`${t(`progress.alerts.sev.${s}`)} · ${summary?.by_severity?.[s] ?? 0}`} color={severity === s ? SEVERITY_COLOR[s] : 'default'} variant={severity === s ? 'filled' : 'outlined'} onClick={() => setSeverity(severity === s ? '' : s)} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" role="group" aria-label={t('progress.alerts.type')}>
            {ALERT_TYPES.map((k) => (
              <Chip key={k} size="small" label={`${t(`progress.alerts.types.${k}`)} · ${summary?.by_type?.[k] ?? 0}`} color={type === k ? 'primary' : 'default'} variant={type === k ? 'filled' : 'outlined'} onClick={() => setType(type === k ? '' : k)} />
            ))}
          </Stack>
        </Stack>
      </SectionCard>
      {q.isLoading ? (
        <CardsSkeleton count={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : rows.length === 0 ? (
        <SectionCard variant="sunken">
          <EmptyState icon={<NotificationsActiveRoundedIcon />} title={t('progress.alerts.emptyTitle')} description={t('progress.alerts.emptyText')} action={filtered ? { label: t('progress.alerts.clear'), onClick: () => { setType(''); setSeverity('') } } : undefined} />
        </SectionCard>
      ) : (
        <Stack spacing={1}>
          {rows.map((a, i) => <AlertRow key={`${a.type}-${a.player?.id}-${i}`} alert={a} showTime />)}
        </Stack>
      )}
    </Stack>
  )
}
