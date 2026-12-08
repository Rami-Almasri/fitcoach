import { Box, ButtonBase, Stack, Typography, alpha, useTheme } from '@mui/material'
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded'
import SportsRoundedIcon from '@mui/icons-material/SportsRounded'
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded'
import { useTranslation } from 'react-i18next'

const ROLES = [
  { email: 'owner@ironhouse.test', icon: AdminPanelSettingsRoundedIcon, en: ['Gym owner', 'Admin panel, billing, CMS, reports'], ar: ['مالك النادي', 'لوحة الإدارة والفوترة والمحتوى والتقارير'] },
  { email: 'coach@ironhouse.test', icon: SportsRoundedIcon, en: ['Coach', 'Workout & program builder, players, check-ins'], ar: ['المدرب', 'منشئ التمارين والبرامج واللاعبين والمتابعات'] },
  { email: 'player@ironhouse.test', icon: DirectionsRunRoundedIcon, en: ['Athlete', 'Today’s workout, live logging, progress, nutrition'], ar: ['الرياضي', 'تمرين اليوم والتسجيل المباشر والتقدم والتغذية'] },
]

/** Portfolio demo only: one-tap sign-in as each role (the demo answers from recorded data). */
export default function DemoAccounts({ onPick, disabled }) {
  const theme = useTheme()
  const { i18n } = useTranslation()
  const ar = i18n.language?.startsWith('ar')
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="eyebrow" color="primary.main">{ar ? 'نسخة تجريبية — اختر دوراً' : 'Live demo — pick a role'}</Typography>
      <Stack spacing={1.25} sx={{ mt: 1.25 }}>
        {ROLES.map((r) => {
          const Icon = r.icon
          const [title, desc] = ar ? r.ar : r.en
          return (
            <ButtonBase
              key={r.email}
              disabled={disabled}
              onClick={() => onPick({ email: r.email, password: 'password', remember: true })}
              sx={{ justifyContent: 'flex-start', textAlign: 'start', gap: 1.5, p: 1.5, borderRadius: 3, border: `1px solid ${theme.palette.divider}`, transition: 'all .15s', '&:hover': { borderColor: theme.palette.primary.main, bgcolor: alpha(theme.palette.primary.main, 0.06) } }}
            >
              <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.palette.primary.main, 0.14), color: 'primary.main', flexShrink: 0 }}>
                <Icon />
              </Box>
              <Box>
                <Typography fontWeight={800}>{title}</Typography>
                <Typography variant="caption" color="text.secondary">{desc}</Typography>
              </Box>
            </ButtonBase>
          )
        })}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
        {ar ? 'هذه النسخة لا تحفظ أي تغييرات.' : 'Demo data only — changes are not saved.'}
      </Typography>
    </Box>
  )
}
