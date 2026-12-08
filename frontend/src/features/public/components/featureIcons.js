import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import TimerRoundedIcon from '@mui/icons-material/TimerRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import SportsGymnasticsRoundedIcon from '@mui/icons-material/SportsGymnasticsRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import PoolRoundedIcon from '@mui/icons-material/PoolRounded'
import SportsMmaRoundedIcon from '@mui/icons-material/SportsMmaRounded'
import SpaRoundedIcon from '@mui/icons-material/SpaRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'
import ChatRoundedIcon from '@mui/icons-material/ChatRounded'
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded'
import LocalDiningRoundedIcon from '@mui/icons-material/LocalDiningRounded'
import MonitorHeartRoundedIcon from '@mui/icons-material/MonitorHeartRounded'
import ScaleRoundedIcon from '@mui/icons-material/ScaleRounded'
import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded'
import BedtimeRoundedIcon from '@mui/icons-material/BedtimeRounded'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded'
import WifiRoundedIcon from '@mui/icons-material/WifiRounded'
import LocalParkingRoundedIcon from '@mui/icons-material/LocalParkingRounded'
import ShowerRoundedIcon from '@mui/icons-material/ShowerRounded'
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded'
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import WhatshotRoundedIcon from '@mui/icons-material/WhatshotRounded'

/** Material icon names used by CMS `features` items (`icon: 'fitness_center'`) → icon components. Unknown → bolt. */
const ICONS = {
  fitness_center: FitnessCenterRoundedIcon,
  dumbbell: FitnessCenterRoundedIcon,
  insights: InsightsRoundedIcon,
  analytics: InsightsRoundedIcon,
  groups: GroupsRoundedIcon,
  group: GroupsRoundedIcon,
  community: GroupsRoundedIcon,
  restaurant: RestaurantRoundedIcon,
  nutrition: LocalDiningRoundedIcon,
  local_dining: LocalDiningRoundedIcon,
  person: PersonRoundedIcon,
  coach: PersonRoundedIcon,
  phone_iphone: PhoneIphoneRoundedIcon,
  smartphone: PhoneIphoneRoundedIcon,
  app: PhoneIphoneRoundedIcon,
  bolt: BoltRoundedIcon,
  energy: BoltRoundedIcon,
  favorite: FavoriteRoundedIcon,
  heart: FavoriteRoundedIcon,
  timer: TimerRoundedIcon,
  self_improvement: SelfImprovementRoundedIcon,
  yoga: SelfImprovementRoundedIcon,
  sports_gymnastics: SportsGymnasticsRoundedIcon,
  mobility: SportsGymnasticsRoundedIcon,
  directions_run: DirectionsRunRoundedIcon,
  run: DirectionsRunRoundedIcon,
  cardio: DirectionsRunRoundedIcon,
  pool: PoolRoundedIcon,
  sports_mma: SportsMmaRoundedIcon,
  boxing: SportsMmaRoundedIcon,
  spa: SpaRoundedIcon,
  recovery: SpaRoundedIcon,
  emoji_events: EmojiEventsRoundedIcon,
  trophy: EmojiEventsRoundedIcon,
  trending_up: TrendingUpRoundedIcon,
  progress: TrendingUpRoundedIcon,
  chat: ChatRoundedIcon,
  message: ChatRoundedIcon,
  calendar_month: CalendarMonthRoundedIcon,
  calendar: CalendarMonthRoundedIcon,
  verified: VerifiedRoundedIcon,
  shield: ShieldRoundedIcon,
  monitor_heart: MonitorHeartRoundedIcon,
  scale: ScaleRoundedIcon,
  water_drop: WaterDropRoundedIcon,
  bedtime: BedtimeRoundedIcon,
  sleep: BedtimeRoundedIcon,
  star: StarRoundedIcon,
  location_on: LocationOnRoundedIcon,
  wifi: WifiRoundedIcon,
  local_parking: LocalParkingRoundedIcon,
  shower: ShowerRoundedIcon,
  school: SchoolRoundedIcon,
  psychology: PsychologyRoundedIcon,
  access_time: AccessTimeRoundedIcon,
  check_circle: CheckCircleRoundedIcon,
  whatshot: WhatshotRoundedIcon,
  fire: WhatshotRoundedIcon,
}

export const FEATURE_ICON_NAMES = Object.keys(ICONS)

export function featureIcon(name) {
  return ICONS[String(name || '').toLowerCase().replace(/-/g, '_')] || BoltRoundedIcon
}
