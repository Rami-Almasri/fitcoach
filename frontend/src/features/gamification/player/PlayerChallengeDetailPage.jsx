import { Box, Button, Chip, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import EventRoundedIcon from '@mui/icons-material/EventRounded'
import LeaderboardRoundedIcon from '@mui/icons-material/LeaderboardRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, KeyValueList, PageHeader, RingProgress, SectionCard, flipInRtl } from '../../../components'
import { useAuth } from '../../../app/AuthProvider'
import useFormat from '../../../hooks/useFormat'
import { playerGamificationApi } from '../api'
import { ChallengeCover, CountdownChip, useTargetLabel } from '../components/ChallengeCard'
import ParticipantsBoard from '../components/ParticipantsBoard'
import { MetricIcon } from '../lib/meta'
import useChallengeMembership from './useChallengeMembership'

/** Player challenge detail: hero, my progress ring, schedule, top participants. */
export default function PlayerChallengeDetailPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const { formatNumber, formatDateTime } = useFormat()
  const target = useTargetLabel()
  const { join, leave } = useChallengeMembership()
  const q = useQuery({ queryKey: ['player', 'challenges', 'detail', id], queryFn: () => playerGamificationApi.challenge(id) })
  const c = q.data

  if (q.isLoading) return (<><Skeleton variant="rounded" height={260} sx={{ borderRadius: 5, mb: 3 }} /><Skeleton variant="rounded" height={320} sx={{ borderRadius: 4 }} /></>)
  if (q.isError) return <SectionCard><ErrorState error={q.error} onRetry={() => q.refetch()} /></SectionCard>

  const mine = c.my_participation
  const joined = Boolean(mine?.joined_at)
  const done = Boolean(mine?.completed_at)
  const full = c.max_participants && (c.participants_count || 0) >= c.max_participants

  return (
    <>
      <PageHeader
        title={c.name}
        sx={{ '& h1': { display: 'none' }, mb: 1.5 }}
        actions={<Button component={RouterLink} to=".." relative="path" color="inherit" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />}>{t('gamification.challenges.backToList')}</Button>}
      />
      <Box sx={{ borderRadius: 5, overflow: 'hidden', border: `1px solid ${theme.fc.border}`, mb: 3, bgcolor: theme.fc.surface.paper }}>
        <ChallengeCover challenge={c} height={180}>
          <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 14, insetInlineStart: 14 }}>
            <CountdownChip challenge={c} size="medium" />
            {c.visibility === 'invite' && <Chip label={t('gamification.challenges.inviteOnly')} sx={{ bgcolor: alpha('#000', 0.45), color: '#fff' }} />}
          </Stack>
        </ChallengeCover>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ p: { xs: 2.5, md: 3.5 } }} alignItems={{ md: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'primary.main' }}>
              <MetricIcon metric={c.metric} sx={{ fontSize: 18 }} />
              <Typography variant="eyebrow">{t(`gamification.metrics.${c.metric}`, { defaultValue: c.metric })}</Typography>
            </Stack>
            <Typography variant="display2" component="h1" sx={{ mt: 0.75, wordBreak: 'break-word' }}>{c.name}</Typography>
            {c.description && <Typography variant="body1" color="text.secondary" sx={{ mt: 1, whiteSpace: 'pre-line', maxWidth: 720 }}>{c.description}</Typography>}
            <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              <Chip icon={<FlagRoundedIcon />} label={`${t('gamification.challenges.target')}: ${target(c)}`} variant="outlined" />
              <Chip icon={<GroupsRoundedIcon />} label={t('gamification.challenges.participants', { n: formatNumber(c.participants_count ?? 0) })} variant="outlined" />
              {c.points_reward > 0 && <Chip icon={<StarsRoundedIcon />} color="warning" label={t('gamification.ptsValue', { value: formatNumber(c.points_reward) })} />}
            </Stack>
          </Box>
          <Stack alignItems="center" spacing={1.5} sx={{ minWidth: 200 }}>
            {joined ? (
              <>
                <RingProgress value={mine.percent || 0} size={148} thickness={12} color={done ? theme.palette.success.main : undefined} caption={mine.rank ? t('gamification.challenges.rank', { rank: mine.rank }) : t('gamification.challenges.myProgress')} aria-label={t('gamification.challenges.myProgress')} />
                <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">
                  {done ? t('gamification.challenges.completedBadge') : t('gamification.challenges.progressValue', { progress: formatNumber(mine.progress), target: formatNumber(c.target_value) })}
                </Typography>
                {c.is_open && !done && <Button size="small" color="inherit" onClick={() => leave(c)}>{t('gamification.challenges.leave')}</Button>}
              </>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', maxWidth: 240 }}>{t('gamification.challenges.notJoinedHint')}</Typography>
                {c.is_open && (
                  <Button size="large" variant="contained" startIcon={<AddRoundedIcon />} disabled={Boolean(full) || join.isPending} onClick={() => join.mutate(c.id)}>
                    {full ? t('gamification.challenges.full') : t('gamification.challenges.join')}
                  </Button>
                )}
              </>
            )}
          </Stack>
        </Stack>
      </Box>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0,2fr) minmax(280px,1fr)' }, alignItems: 'start' }}>
        <SectionCard title={t('gamification.challenges.leaderboard')} subtitle={t('gamification.challenges.leaderboardSub')} icon={<LeaderboardRoundedIcon />}>
          {(c.top_participants || []).length ? (
            <ParticipantsBoard challenge={c} highlightId={user?.player_id} />
          ) : (
            <EmptyState compact icon={<GroupsRoundedIcon />} title={t('gamification.challenges.noParticipants')} description={t('gamification.challenges.noParticipantsText')} />
          )}
        </SectionCard>
        <SectionCard title={t('gamification.challenges.schedule')} icon={<EventRoundedIcon />}>
          <KeyValueList
            items={[
              { label: t('gamification.challenges.starts'), value: formatDateTime(c.starts_at) },
              { label: t('gamification.challenges.ends'), value: formatDateTime(c.ends_at) },
              { label: t('gamification.challenges.target'), value: target(c) },
              { label: t('gamification.challenges.reward'), value: c.points_reward > 0 ? t('gamification.ptsValue', { value: formatNumber(c.points_reward) }) : '—' },
            ]}
          />
        </SectionCard>
      </Box>
    </>
  )
}
