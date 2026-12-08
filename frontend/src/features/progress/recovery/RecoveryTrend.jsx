import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { LineChartCard } from '../../../components/charts'
import useFormat from '../../../hooks/useFormat'
import '../i18n'

/** Readiness + sleep trend chart. `api` = recoveryApi(base). */
export default function RecoveryTrend({ api, queryKey, days = 30 }) {
  const { t } = useTranslation()
  const { formatDate } = useFormat()
  const q = useQuery({ queryKey: [...queryKey, 'trend', days], queryFn: () => api.trend({ days }) })
  const points = q.data?.points || []
  return (
    <LineChartCard
      title={t('progress.recovery.trend')} subtitle={t('progress.recovery.trendHint')}
      data={points} xKey="date" xFormatter={(d) => formatDate(d, { month: 'short', day: 'numeric' })}
      series={[{ key: 'readiness', label: t('progress.recovery.readiness') }, { key: 'sleep_hours', label: t('progress.recovery.sleepHours') }]}
      legend dots={points.length < 20} height={280} loading={q.isLoading} error={q.error} onRetry={() => q.refetch()}
    />
  )
}
