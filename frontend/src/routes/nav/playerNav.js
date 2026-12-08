import TodayRoundedIcon from '@mui/icons-material/TodayRounded'
import BatteryChargingFullRoundedIcon from '@mui/icons-material/BatteryChargingFullRounded'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import LeaderboardRoundedIcon from '@mui/icons-material/LeaderboardRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'

/**
 * Player sidebar (desktop) + bottom navigation (mobile). `mobile: true` items appear in the bottom bar
 * (max 5, in order). The Profile item points at the account page, which always exists.
 */
const playerNav = [
  {
    titleKey: 'nav.groups.training',
    items: [
      { key: 'today', labelKey: 'nav.today', path: '/player', icon: TodayRoundedIcon, mobile: true },
      { key: 'workouts', labelKey: 'nav.workouts', path: '/player/workouts', icon: FitnessCenterRoundedIcon, mobile: true },
      { key: 'history', labelKey: 'nav.history', path: '/player/history', icon: HistoryRoundedIcon },
      { key: 'progress', labelKey: 'nav.progress', path: '/player/progress', icon: TrendingUpRoundedIcon, mobile: true },
      { key: 'exercises', labelKey: 'nav.exercises', path: '/player/exercises', icon: MenuBookRoundedIcon },
      { key: 'muscle-map', labelKey: 'nav.muscleMap', path: '/player/muscle-map', icon: AccessibilityNewRoundedIcon },
    ],
  },
  {
    titleKey: 'nav.groups.wellbeing',
    items: [
      { key: 'recovery', labelKey: 'nav.recovery', path: '/player/recovery', icon: BatteryChargingFullRoundedIcon, feature: 'recovery' },
      { key: 'checkins', labelKey: 'nav.checkins', path: '/player/check-ins', icon: FactCheckRoundedIcon, feature: 'checkins' },
      { key: 'habits', labelKey: 'nav.habits', path: '/player/habits', icon: TaskAltRoundedIcon, feature: 'habits' },
      { key: 'nutrition', labelKey: 'nav.nutrition', path: '/player/nutrition', icon: RestaurantRoundedIcon, feature: 'nutrition' },
      { key: 'meal-plans', labelKey: 'nav.mealPlans', path: '/player/meal-plans', icon: MenuBookRoundedIcon, feature: 'nutrition' },
      { key: 'messages', labelKey: 'nav.messages', path: '/player/messages', icon: ForumRoundedIcon, feature: 'messaging', mobile: true },
    ],
  },
  {
    titleKey: 'nav.groups.community',
    items: [
      { key: 'challenges', labelKey: 'nav.challenges', path: '/player/challenges', icon: EmojiEventsRoundedIcon, feature: 'gamification' },
      { key: 'leaderboard', labelKey: 'nav.leaderboard', path: '/player/leaderboard', icon: LeaderboardRoundedIcon, feature: 'gamification' },
      { key: 'achievements', labelKey: 'nav.achievements', path: '/player/achievements', icon: MilitaryTechRoundedIcon, feature: 'gamification' },
    ],
  },
  {
    titleKey: 'nav.groups.account',
    items: [
      { key: 'calendar', labelKey: 'nav.calendar', path: '/player/calendar', icon: CalendarMonthRoundedIcon, feature: 'calendar' },
      { key: 'classes', labelKey: 'nav.classes', path: '/player/classes', icon: GroupsRoundedIcon, feature: 'classes' },
      { key: 'membership', labelKey: 'nav.membership', path: '/player/membership', icon: CardMembershipRoundedIcon },
      { key: 'profile', labelKey: 'nav.profile', path: '/player/account', icon: PersonRoundedIcon, mobile: true },
    ],
  },
]

export default playerNav
