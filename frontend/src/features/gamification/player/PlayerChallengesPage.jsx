import { Box, Button, Skeleton, Tab, Tabs } from '@mui/material'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SectionCard } from '../../../components'
import { playerGamificationApi } from '../api'
import ChallengeCard from '../components/ChallengeCard'
import useChallengeMembership from './useChallengeMembership'

const SCOPES = ['available', 'mine', 'completed']
const EMPTY = { available: 'emptyAvailable', mine: 'emptyMine', completed: 'emptyCompleted' }

/** Player challenges: available / mine / completed tabs of challenge cards. */
export default function PlayerChallengesPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const scope = SCOPES.includes(params.get('tab')) ? params.get('tab') : 'available'
  const { join, leave } = useChallengeMembership()
  const q = useQuery({ queryKey: ['player', 'challenges', scope], queryFn: () => playerGamificationApi.challenges({ scope, per_page: 50 }) })
  const rows = q.data?.data || []

  const actionFor = (c) => {
    const mine = c.my_participation
    if (mine?.joined_at) {
      if (!c.is_open || mine.completed_at) return null
      return <Button size="small" color="inherit" onClick={() => leave(c)}>{t('gamification.challenges.leave')}</Button>
    }
    if (!c.is_open) return null
    const full = c.max_participants && (c.participants_count || 0) >= c.max_participants
    return (
      <Button size="small" variant="contained" startIcon={<AddRoundedIcon />} disabled={Boolean(full) || (join.isPending && join.variables === c.id)} onClick={() => join.mutate(c.id)}>
        {mine?.invited_at ? t('gamification.challenges.invited') : t('gamification.challenges.join')}
      </Button>
    )
  }

  return (
    <>
      <PageHeader title={t('gamification.challenges.title')} subtitle={t('gamification.challenges.subtitle')}>
        <Tabs value={scope} onChange={(_, v) => setParams(v === 'available' ? {} : { tab: v }, { replace: true })} variant="scrollable" allowScrollButtonsMobile aria-label={t('gamification.challenges.title')}>
          {SCOPES.map((s) => <Tab key={s} value={s} label={t(`gamification.challenges.tabs.${s}`)} />)}
        </Tabs>
      </PageHeader>
      {q.isLoading ? (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', lg: 'repeat(3,1fr)' } }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={300} sx={{ borderRadius: 4 }} />)}
        </Box>
      ) : q.isError ? (
        <SectionCard><ErrorState error={q.error} onRetry={() => q.refetch()} /></SectionCard>
      ) : !rows.length ? (
        <SectionCard>
          <EmptyState
            icon={<EmojiEventsRoundedIcon />}
            title={t(`gamification.challenges.${EMPTY[scope]}`)}
            description={t(`gamification.challenges.${EMPTY[scope]}Text`)}
            action={scope !== 'available' ? { label: t('gamification.challenges.browse'), onClick: () => setParams({}, { replace: true }) } : undefined}
          />
        </SectionCard>
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', lg: 'repeat(3, minmax(0,1fr))' } }}>
          {rows.map((c) => <ChallengeCard key={c.id} challenge={c} onOpen={() => navigate(String(c.id))} action={actionFor(c)} />)}
        </Box>
      )}
    </>
  )
}
