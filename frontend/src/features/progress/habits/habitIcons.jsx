import WaterDropRoundedIcon from '@mui/icons-material/WaterDropRounded'
import DirectionsWalkRoundedIcon from '@mui/icons-material/DirectionsWalkRounded'
import BedtimeRoundedIcon from '@mui/icons-material/BedtimeRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import RestaurantRoundedIcon from '@mui/icons-material/RestaurantRounded'
import MedicationRoundedIcon from '@mui/icons-material/MedicationRounded'
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import SpaRoundedIcon from '@mui/icons-material/SpaRounded'
import LocalDrinkRoundedIcon from '@mui/icons-material/LocalDrinkRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'

/** Icon keys stored by the API (`habit.icon`) mapped to MUI icons (technical constants, not business data). */
export const HABIT_ICONS = {
  water: WaterDropRoundedIcon, steps: DirectionsWalkRoundedIcon, bedtime: BedtimeRoundedIcon, self_improvement: SelfImprovementRoundedIcon,
  fitness: FitnessCenterRoundedIcon, restaurant: RestaurantRoundedIcon, medication: MedicationRoundedIcon, book: MenuBookRoundedIcon,
  run: DirectionsRunRoundedIcon, heart: FavoriteRoundedIcon, spa: SpaRoundedIcon, drink: LocalDrinkRoundedIcon, check: TaskAltRoundedIcon,
}

export function HabitIcon({ name, ...props }) {
  const Icon = HABIT_ICONS[name] || TaskAltRoundedIcon
  return <Icon {...props} />
}
