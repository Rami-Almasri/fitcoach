import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded'
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded'
import RouteRoundedIcon from '@mui/icons-material/RouteRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import NotificationImportantRoundedIcon from '@mui/icons-material/NotificationImportantRounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'

/** Coach sidebar — same item shape as adminNav. */
const coachNav = [
  {
    titleKey: 'nav.groups.overview',
    items: [
      { key: 'dashboard', labelKey: 'nav.dashboard', path: '/coach', icon: SpaceDashboardRoundedIcon },
      { key: 'players', labelKey: 'nav.players', path: '/coach/players', icon: GroupsRoundedIcon, permission: 'players.view' },
      { key: 'calendar', labelKey: 'nav.calendar', path: '/coach/calendar', icon: CalendarMonthRoundedIcon },
    ],
  },
  {
    titleKey: 'nav.groups.training',
    items: [
      { key: 'workouts', labelKey: 'nav.workouts', path: '/coach/workouts', icon: ViewListRoundedIcon, permission: 'workouts.view' },
      { key: 'programs', labelKey: 'nav.programs', path: '/coach/programs', icon: RouteRoundedIcon, permission: 'programs.view' },
      { key: 'exercises', labelKey: 'nav.exercises', path: '/coach/exercises', icon: FitnessCenterRoundedIcon, permission: 'exercises.view' },
    ],
  },
  {
    titleKey: 'nav.groups.coaching',
    items: [
      { key: 'checkins', labelKey: 'nav.checkins', path: '/coach/check-ins', icon: FactCheckRoundedIcon, permission: 'checkins.view', feature: 'checkins' },
      { key: 'habits', labelKey: 'nav.habits', path: '/coach/habits', icon: TaskAltRoundedIcon, permission: 'habits.manage', feature: 'habits' },
      { key: 'nutrition', labelKey: 'nav.nutrition', path: '/coach/nutrition', icon: RestaurantRoundedIcon, permission: 'nutrition.manage', feature: 'nutrition' },
      { key: 'messages', labelKey: 'nav.messages', path: '/coach/messages', icon: ForumRoundedIcon, feature: 'messaging' },
      { key: 'announcements', labelKey: 'nav.announcements', path: '/coach/announcements', icon: CampaignRoundedIcon, permission: 'announcements.send' },
      { key: 'challenges', labelKey: 'nav.challenges', path: '/coach/challenges', icon: EmojiEventsRoundedIcon, permission: 'challenges.manage', feature: 'challenges' },
      { key: 'alerts', labelKey: 'nav.alerts', path: '/coach/alerts', icon: NotificationImportantRoundedIcon },
      { key: 'analytics', labelKey: 'nav.analytics', path: '/coach/analytics', icon: InsightsRoundedIcon, permission: 'reports.view' },
    ],
  },
]

export default coachNav
