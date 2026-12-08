import { useMemo } from 'react'
import { Box, ButtonBase, Chip, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Grid2 as Grid } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import PageHeader from '../../../components/display/PageHeader'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import useFormat from '../../../hooks/useFormat'
import { playerTrainingApi } from '../api'
import { usePrValue } from './PrCelebration'
import '../i18n'

/** Trophy case: current best per exercise and PR type. */
export default function PersonalRecordsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const fmt = usePrValue()
  const { formatDate } = useFormat()
  const q = useQuery({ queryKey: ['player', 'prs', 'current'], queryFn: () => playerTrainingApi.personalRecords({ current: 1, per_page: 100 }) })

  const byExercise = useMemo(() => {
    const map = new Map()
    ;(q.data?.data || []).forEach((pr) => {
      const key = pr.exercise_id
      if (!map.has(key)) map.set(key, { exercise: pr.exercise, records: [] })
      map.get(key).records.push(pr)
    })
    return [...map.values()].sort((a, b) => Math.max(...b.records.map((r) => +new Date(r.achieved_at))) - Math.max(...a.records.map((r) => +new Date(r.achieved_at))))
  }, [q.data])

  const gold = '#FFC93C'
  return (
    <Stack spacing={3}>
      <PageHeader title={t('training.pr.personalRecords')} />
      {q.isLoading ? (
        <CardsSkeleton count={6} height={150} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : byExercise.length === 0 ? (
        <EmptyState icon={<EmojiEventsRoundedIcon />} title={t('training.pr.noPrs')} description={t('training.pr.noPrsText')} action={{ label: t('training.workouts'), to: '/player/workouts', component: RouterLink }} />
      ) : (
        <Grid container spacing={2}>
          {byExercise.map(({ exercise, records }) => {
            const headline = records.find((r) => r.type === 'estimated_1rm') || records.find((r) => r.type === 'max_weight') || records[0]
            return (
              <Grid key={exercise?.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <ButtonBase
                  component={RouterLink}
                  to={`/player/exercises/${exercise?.id}/history`}
                  sx={{ width: '100%', display: 'block', textAlign: 'start', p: 2.5, borderRadius: 4, border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', transition: 'transform .15s, border-color .15s', '&:hover': { transform: 'translateY(-2px)', borderColor: alpha(gold, 0.5) } }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ width: 40, height: 40, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(gold, 0.15), color: gold }}>
                      <EmojiEventsRoundedIcon />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={800} noWrap>{exercise?.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{formatDate(headline.achieved_at)}</Typography>
                    </Box>
                  </Stack>
                  <Typography variant="stat" dir="ltr" sx={{ display: 'block', mt: 2, color: gold }}>{fmt(headline)}</Typography>
                  <Typography variant="caption" color="text.secondary">{t(`training.pr.${headline.type}`)}</Typography>
                  <Stack direction="row" spacing={0.75} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 0.75 }}>
                    {records.filter((r) => r !== headline).map((r) => (
                      <Chip key={r.id} size="small" variant="outlined" label={`${t(`training.pr.${r.type}`)}: ${fmt(r)}`} />
                    ))}
                  </Stack>
                </ButtonBase>
              </Grid>
            )
          })}
        </Grid>
      )}
    </Stack>
  )
}
