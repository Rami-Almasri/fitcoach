import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import ForumRoundedIcon from '@mui/icons-material/ForumRounded'
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded'
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded'
import StraightenRoundedIcon from '@mui/icons-material/StraightenRounded'
import EventSeatRoundedIcon from '@mui/icons-material/EventSeatRounded'
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded'
import FlagRoundedIcon from '@mui/icons-material/FlagRounded'
import StairsRoundedIcon from '@mui/icons-material/StairsRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import CardMembershipRoundedIcon from '@mui/icons-material/CardMembershipRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded'
import SelfImprovementRoundedIcon from '@mui/icons-material/SelfImprovementRounded'
import HandymanRoundedIcon from '@mui/icons-material/HandymanRounded'
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded'
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded'
import RouteRoundedIcon from '@mui/icons-material/RouteRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import MarkEmailUnreadRoundedIcon from '@mui/icons-material/MarkEmailUnreadRounded'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded'
import ArticleRoundedIcon from '@mui/icons-material/ArticleRounded'
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded'
import QuizRoundedIcon from '@mui/icons-material/QuizRounded'
import PermMediaRoundedIcon from '@mui/icons-material/PermMediaRounded'
import ManageAccountsRoundedIcon from '@mui/icons-material/ManageAccountsRounded'
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import DynamicFormRoundedIcon from '@mui/icons-material/DynamicFormRounded'
import ToggleOnRoundedIcon from '@mui/icons-material/ToggleOnRounded'
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded'
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded'
import MonitorHeartRoundedIcon from '@mui/icons-material/MonitorHeartRounded'
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded'

/**
 * Admin sidebar. Items render only when (a) a route for `path` is registered in adminRoutes.jsx,
 * (b) the user has `permission` (if set) and (c) `feature` is enabled (if set).
 * @type {{ titleKey: string, items: { key: string, labelKey: string, path: string, icon: any, permission?: string|string[], feature?: string }[] }[]}
 */
const adminNav = [
  {
    titleKey: 'nav.groups.overview',
    items: [{ key: 'dashboard', labelKey: 'nav.dashboard', path: '/admin', icon: SpaceDashboardRoundedIcon }],
  },
  {
    titleKey: 'nav.groups.gym',
    items: [
      { key: 'gyms', labelKey: 'nav.gyms', path: '/admin/gyms', icon: ApartmentRoundedIcon, permission: 'gyms.create' },
      { key: 'my-gym', labelKey: 'nav.myGym', path: '/admin/my-gym', icon: StorefrontRoundedIcon, permission: 'gyms.update' },
      { key: 'coaches', labelKey: 'nav.coaches', path: '/admin/coaches', icon: SportsRoundedIcon, permission: 'coaches.view' },
      { key: 'players', labelKey: 'nav.players', path: '/admin/players', icon: GroupsRoundedIcon, permission: 'players.view' },
      { key: 'memberships', labelKey: 'nav.memberships', path: '/admin/memberships', icon: CardMembershipRoundedIcon, permission: 'memberships.view' },
    ],
  },
  {
    titleKey: 'nav.groups.training',
    items: [
      { key: 'exercises', labelKey: 'nav.exercises', path: '/admin/exercises', icon: FitnessCenterRoundedIcon, permission: 'exercises.view' },
      { key: 'muscle-groups', labelKey: 'nav.muscleGroups', path: '/admin/muscle-groups', icon: AccessibilityNewRoundedIcon, permission: 'muscles.manage' },
      { key: 'body-regions', labelKey: 'nav.bodyRegions', path: '/admin/body-regions', icon: SelfImprovementRoundedIcon, permission: 'muscles.manage' },
      { key: 'equipment', labelKey: 'nav.equipment', path: '/admin/equipment', icon: HandymanRoundedIcon, permission: 'equipment.manage' },
      { key: 'exercise-categories', labelKey: 'nav.exerciseCategories', path: '/admin/exercise-categories', icon: CategoryRoundedIcon, permission: 'categories.manage' },
      { key: 'training-goals', labelKey: 'nav.trainingGoals', path: '/admin/training-goals', icon: FlagRoundedIcon, permission: 'lookups.manage' },
      { key: 'experience-levels', labelKey: 'nav.experienceLevels', path: '/admin/experience-levels', icon: StairsRoundedIcon, permission: 'lookups.manage' },
      { key: 'measurement-types', labelKey: 'nav.measurementTypes', path: '/admin/measurement-types', icon: StraightenRoundedIcon, permission: 'lookups.manage' },
      { key: 'foods', labelKey: 'nav.foods', path: '/admin/foods', icon: RestaurantMenuRoundedIcon, permission: 'foods.manage', feature: 'nutrition' },
      { key: 'workout-templates', labelKey: 'nav.workoutTemplates', path: '/admin/workout-templates', icon: ViewListRoundedIcon, permission: 'workouts.view' },
      { key: 'programs', labelKey: 'nav.programs', path: '/admin/programs', icon: RouteRoundedIcon, permission: 'programs.view' },
    ],
  },
  {
    titleKey: 'nav.groups.engagement',
    items: [
      { key: 'challenges', labelKey: 'nav.challenges', path: '/admin/challenges', icon: EmojiEventsRoundedIcon, permission: 'challenges.manage', feature: 'gamification' },
      { key: 'badges', labelKey: 'nav.badges', path: '/admin/badges', icon: MilitaryTechRoundedIcon, permission: 'gamification.manage', feature: 'gamification' },
      { key: 'habits', labelKey: 'nav.habits', path: '/admin/habits', icon: TaskAltRoundedIcon, permission: 'habits.manage', feature: 'habits' },
      { key: 'checkin-forms', labelKey: 'nav.checkinForms', path: '/admin/check-in-forms', icon: FactCheckRoundedIcon, permission: 'checkins.view', feature: 'checkins' },
      { key: 'messages', labelKey: 'nav.messages', path: '/admin/messages', icon: ForumRoundedIcon, permission: 'messages.use', feature: 'messaging' },
      { key: 'announcements', labelKey: 'nav.announcements', path: '/admin/announcements', icon: CampaignRoundedIcon, permission: 'announcements.send' },
      { key: 'notification-templates', labelKey: 'nav.notificationTemplates', path: '/admin/notification-templates', icon: MarkEmailUnreadRoundedIcon, permission: 'notifications.manage' },
    ],
  },
  {
    titleKey: 'nav.groups.business',
    items: [
      { key: 'classes', labelKey: 'nav.classes', path: '/admin/classes', icon: EventSeatRoundedIcon, permission: 'classes.manage', feature: 'classes' },
      { key: 'membership-plans', labelKey: 'nav.membershipPlans', path: '/admin/membership-plans', icon: WorkspacePremiumRoundedIcon, permission: 'memberships.manage' },
      { key: 'payments', labelKey: 'nav.payments', path: '/admin/payments', icon: PaymentsRoundedIcon, permission: 'payments.view', feature: 'payments' },
      { key: 'invoices', labelKey: 'nav.invoices', path: '/admin/invoices', icon: ReceiptLongRoundedIcon, permission: 'payments.view', feature: 'payments' },
      { key: 'coupons', labelKey: 'nav.coupons', path: '/admin/coupons', icon: LocalOfferRoundedIcon, permission: 'coupons.manage', feature: 'payments' },
    ],
  },
  {
    titleKey: 'nav.groups.content',
    items: [
      { key: 'pages', labelKey: 'nav.pages', path: '/admin/pages', icon: ArticleRoundedIcon, permission: 'cms.manage' },
      { key: 'blog', labelKey: 'nav.blog', path: '/admin/blog', icon: EditNoteRoundedIcon, permission: 'cms.manage' },
      { key: 'faq', labelKey: 'nav.faq', path: '/admin/faq', icon: QuizRoundedIcon, permission: 'cms.manage' },
      { key: 'media', labelKey: 'nav.media', path: '/admin/media', icon: PermMediaRoundedIcon, permission: 'media.manage' },
    ],
  },
  {
    titleKey: 'nav.groups.system',
    items: [
      { key: 'users', labelKey: 'nav.users', path: '/admin/users', icon: ManageAccountsRoundedIcon, permission: 'users.view' },
      { key: 'roles', labelKey: 'nav.roles', path: '/admin/roles', icon: AdminPanelSettingsRoundedIcon, permission: 'roles.manage' },
      { key: 'role-templates', labelKey: 'nav.roleTemplates', path: '/admin/role-templates', icon: ContentCopyRoundedIcon, permission: 'roles.manage' },
      { key: 'settings', labelKey: 'nav.settings', path: '/admin/settings', icon: SettingsRoundedIcon, permission: 'settings.manage' },
      { key: 'branding', labelKey: 'nav.branding', path: '/admin/branding', icon: PaletteRoundedIcon, permission: 'branding.manage' },
      { key: 'custom-fields', labelKey: 'nav.customFields', path: '/admin/custom-fields', icon: DynamicFormRoundedIcon, permission: 'custom_fields.manage' },
      { key: 'feature-flags', labelKey: 'nav.featureFlags', path: '/admin/feature-flags', icon: ToggleOnRoundedIcon, permission: 'features.manage' },
      { key: 'integrations', labelKey: 'nav.integrations', path: '/admin/integrations', icon: ExtensionRoundedIcon, permission: 'integrations.manage' },
      { key: 'audit-logs', labelKey: 'nav.auditLogs', path: '/admin/audit-logs', icon: HistoryRoundedIcon, permission: 'audit.view' },
      { key: 'system-health', labelKey: 'nav.systemHealth', path: '/admin/system-health', icon: MonitorHeartRoundedIcon, permission: 'system.health' },
      { key: 'reports', labelKey: 'nav.reports', path: '/admin/reports', icon: AssessmentRoundedIcon, permission: 'reports.view' },
    ],
  },
]

export default adminNav
