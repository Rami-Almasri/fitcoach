import { Box, Tab, Tabs } from '@mui/material'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import LeaderboardRoundedIcon from '@mui/icons-material/LeaderboardRounded'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../../components'
import BadgesTab from './BadgesTab'
import LevelsTab from './LevelsTab'
import PointRulesTab from './PointRulesTab'
import LeaderboardsTab from './LeaderboardsTab'

const TABS = [
  { key: 'badges', icon: <MilitaryTechRoundedIcon />, Component: BadgesTab },
  { key: 'levels', icon: <TrendingUpRoundedIcon />, Component: LevelsTab },
  { key: 'rules', icon: <StarsRoundedIcon />, Component: PointRulesTab },
  { key: 'boards', icon: <LeaderboardRoundedIcon />, Component: LeaderboardsTab },
]

/** Admin gamification hub (`/admin/badges`): badges, levels, point rules, leaderboards. */
export default function GamificationHubPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const current = TABS.find((x) => x.key === params.get('tab')) || TABS[0]
  const { Component } = current
  return (
    <>
      <PageHeader title={t('gamification.hub.title')} subtitle={t('gamification.hub.subtitle')}>
        <Tabs
          value={current.key}
          onChange={(_, v) => setParams(v === 'badges' ? {} : { tab: v }, { replace: true })}
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label={t('gamification.hub.title')}
        >
          {TABS.map((x) => <Tab key={x.key} value={x.key} icon={x.icon} iconPosition="start" label={t(`gamification.hub.tabs.${x.key}`)} sx={{ minHeight: 48 }} />)}
        </Tabs>
      </PageHeader>
      <Box role="tabpanel" aria-label={t(`gamification.hub.tabs.${current.key}`)}>
        <Component key={current.key} />
      </Box>
    </>
  )
}
