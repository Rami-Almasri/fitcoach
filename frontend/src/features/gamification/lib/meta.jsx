import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import EventRepeatRoundedIcon from '@mui/icons-material/EventRepeatRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded'
import DiamondRoundedIcon from '@mui/icons-material/DiamondRounded'
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded'
import SportsMartialArtsRoundedIcon from '@mui/icons-material/SportsMartialArtsRounded'
import PoolRoundedIcon from '@mui/icons-material/PoolRounded'
import DirectionsBikeRoundedIcon from '@mui/icons-material/DirectionsBikeRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import BedtimeRoundedIcon from '@mui/icons-material/BedtimeRounded'
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import CrisisAlertRoundedIcon from '@mui/icons-material/CrisisAlertRounded'
import LoginRoundedIcon from '@mui/icons-material/LoginRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import GradeRoundedIcon from '@mui/icons-material/GradeRounded'

/** Curated Material icon names (as stored by the API) → icon components. */
export const ICONS = {
  military_tech: MilitaryTechRoundedIcon,
  emoji_events: EmojiEventsRoundedIcon,
  workspace_premium: WorkspacePremiumRoundedIcon,
  stars: StarsRoundedIcon,
  grade: GradeRoundedIcon,
  diamond: DiamondRoundedIcon,
  shield: ShieldRoundedIcon,
  fitness_center: FitnessCenterRoundedIcon,
  local_fire_department: LocalFireDepartmentRoundedIcon,
  bolt: BoltRoundedIcon,
  directions_run: DirectionsRunRoundedIcon,
  directions_bike: DirectionsBikeRoundedIcon,
  pool: PoolRoundedIcon,
  sports_martial_arts: SportsMartialArtsRoundedIcon,
  self_improvement: SelfImprovementRoundedIcon,
  trending_up: TrendingUpRoundedIcon,
  event_repeat: EventRepeatRoundedIcon,
  fact_check: FactCheckRoundedIcon,
  task_alt: TaskAltRoundedIcon,
  water_drop: WaterDropRoundedIcon,
  restaurant: RestaurantRoundedIcon,
  bedtime: BedtimeRoundedIcon,
  favorite: FavoriteRoundedIcon,
  rocket_launch: RocketLaunchRoundedIcon,
  auto_awesome: AutoAwesomeRoundedIcon,
  groups: GroupsRoundedIcon,
}
export const ICON_NAMES = Object.keys(ICONS)

/** Renders an API icon name, falling back to a medal. */
export function GamIcon({ name, fallback = MilitaryTechRoundedIcon, ...props }) {
  const Icon = ICONS[name] || fallback
  return <Icon {...props} />
}

export const TIERS = ['bronze', 'silver', 'gold', 'platinum']
export const TIER_COLORS = { bronze: '#CD7F32', silver: '#B8C0CC', gold: '#F5C542', platinum: '#9BE7F0' }
export const tierColor = (tier) => TIER_COLORS[tier] || TIER_COLORS.bronze

export const BADGE_METRICS = ['workouts_completed', 'prs_total', 'streak_days', 'checkins_submitted', 'habit_logs', 'points_total', 'challenge_wins']
export const CHALLENGE_METRICS = [...BADGE_METRICS, 'custom']
export const OPERATORS = ['gte', 'gt', 'eq']
export const CRITERIA_PERIODS = ['all_time', '30d', '7d']
export const CHALLENGE_STATUSES = ['draft', 'active', 'completed', 'cancelled']
export const VISIBILITIES = ['public', 'invite']
export const POINT_EVENTS = ['workout.completed', 'pr.created', 'checkin.submitted', 'habit.logged', 'challenge.completed', 'login.daily']
export const BOARD_METRICS = ['points', 'xp', 'workouts', 'prs', 'streak']
export const BOARD_PERIODS = ['week', 'month', 'all_time']

export const CHALLENGE_STATUS_MAP = {
  draft: { color: 'default', labelKey: 'gamification.challengeStatus.draft' },
  active: { color: 'success', labelKey: 'gamification.challengeStatus.active' },
  completed: { color: 'info', labelKey: 'gamification.challengeStatus.completed' },
  cancelled: { color: 'error', labelKey: 'gamification.challengeStatus.cancelled' },
}
export const ACTIVE_MAP = {
  active: { color: 'success', labelKey: 'gamification.active' },
  inactive: { color: 'default', labelKey: 'gamification.inactive' },
}

/** Metric icon for challenges / criteria. */
export const METRIC_ICONS = {
  workouts_completed: FitnessCenterRoundedIcon,
  prs_total: EmojiEventsRoundedIcon,
  streak_days: LocalFireDepartmentRoundedIcon,
  checkins_submitted: FactCheckRoundedIcon,
  habit_logs: WaterDropRoundedIcon,
  points_total: StarsRoundedIcon,
  challenge_wins: WorkspacePremiumRoundedIcon,
  custom: TuneRoundedIcon,
}
export function MetricIcon({ metric, ...props }) {
  const Icon = METRIC_ICONS[metric] || CrisisAlertRoundedIcon
  return <Icon {...props} />
}

/** Icon for a points transaction source. */
export const SOURCE_ICONS = {
  workout_log: FitnessCenterRoundedIcon,
  personal_record: EmojiEventsRoundedIcon,
  check_in: FactCheckRoundedIcon,
  habit_log: WaterDropRoundedIcon,
  challenge: WorkspacePremiumRoundedIcon,
  badge: MilitaryTechRoundedIcon,
  daily_login: LoginRoundedIcon,
  manual: TuneRoundedIcon,
}

/** i18n key for a point-rule event key ("workout.completed" → events.workout_completed). */
export const eventKey = (key) => `gamification.events.${String(key || 'manual').replace(/\./g, '_')}`

/** Countdown label for a challenge: starts in / ends in / ended. */
export function countdown(t, startsAt, endsAt, now = Date.now()) {
  const start = startsAt ? new Date(startsAt).getTime() : null
  const end = endsAt ? new Date(endsAt).getTime() : null
  const span = (ms) => {
    const mins = Math.max(0, Math.floor(ms / 60000))
    const d = Math.floor(mins / 1440)
    const h = Math.floor((mins % 1440) / 60)
    const m = mins % 60
    if (d > 0) return t('gamification.time.dh', { d, h })
    if (h > 0) return t('gamification.time.hm', { h, m })
    return t('gamification.time.m', { m })
  }
  if (start && start > now) return { state: 'upcoming', label: t('gamification.time.startsIn', { time: span(start - now) }), urgent: false }
  if (end && end > now) return { state: 'running', label: t('gamification.time.endsIn', { time: span(end - now) }), urgent: end - now < 3 * 86400000 }
  return { state: 'ended', label: t('gamification.time.ended'), urgent: false }
}

/** Builds a translatable payload, dropping empty locales. Returns `null` when everything is empty. */
export function cleanTranslatable(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value.trim() || null
  const out = {}
  Object.entries(value).forEach(([k, v]) => {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim()
  })
  return Object.keys(out).length ? out : null
}

/** Value object for FormTranslatableField from an API row. */
export const translationsOf = (row, field) => {
  const tr = row?.translations?.[field]
  if (tr && typeof tr === 'object' && !Array.isArray(tr)) return { en: '', ar: '', ...tr }
  return { en: row?.[field] || '', ar: '' }
}

/** "Platform" scope chip helpers. */
export const isPlatformRow = (row) => row?.editable === false
