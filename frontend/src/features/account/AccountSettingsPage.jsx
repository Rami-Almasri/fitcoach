import { Box, Grid2 as Grid, Stack, Tab, Tabs, Typography, alpha, useTheme } from '@mui/material'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../components/display/PageHeader'
import UserAvatar from '../../components/display/UserAvatar'
import { useAuth } from '../../app/AuthProvider'
import ProfileTab from './ProfileTab'
import SecurityTab from './SecurityTab'
import SessionsTab from './SessionsTab'
import PreferencesTab from './PreferencesTab'

const TABS = [
  { key: 'profile', icon: PersonRoundedIcon, Component: ProfileTab },
  { key: 'security', icon: LockRoundedIcon, Component: SecurityTab },
  { key: 'sessions', icon: DevicesRoundedIcon, Component: SessionsTab },
  { key: 'preferences', icon: TuneRoundedIcon, Component: PreferencesTab },
]

/** Account settings for every portal: profile, password, active sessions, language & theme. Tab synced to ?tab=. */
export default function AccountSettingsPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const current = TABS.findIndex((x) => x.key === params.get('tab'))
  const idx = current === -1 ? 0 : current
  const { Component } = TABS[idx]

  return (
    <Box>
      <PageHeader title={t('account.title')} subtitle={t('account.subtitle')} />
      <Box sx={{ p: { xs: 2, md: 3 }, mb: 3, borderRadius: 4, border: `1px solid ${theme.fc.border}`, background: theme.fc.gradients.hero, display: 'flex', alignItems: 'center', gap: 2 }}>
        <UserAvatar user={user} size={64} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" noWrap>
            {user?.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {user?.email}
          </Typography>
          {user?.roles?.length > 0 && (
            <Stack direction="row" spacing={0.75} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
              {user.roles.map((r) => (
                <Box key={r} component="span" sx={{ px: 1, py: 0.25, borderRadius: 1.5, fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', bgcolor: alpha(theme.fc.brand.secondary, 0.16), color: theme.palette.secondary.main }}>
                  {r}
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      </Box>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Tabs
            orientation="vertical"
            value={idx}
            onChange={(_, v) => setParams({ tab: TABS[v].key }, { replace: true })}
            variant="scrollable"
            sx={{
              display: { xs: 'none', md: 'flex' },
              '& .MuiTabs-indicator': { insetInlineStart: 0, right: 'auto', width: 3, borderRadius: 3 },
              '& .MuiTab-root': { justifyContent: 'flex-start', minHeight: 44, borderRadius: 2.5, px: 2, gap: 1.25, '&.Mui-selected': { bgcolor: 'action.selected' } },
            }}
          >
            {TABS.map((tab) => (
              <Tab key={tab.key} icon={<tab.icon fontSize="small" />} iconPosition="start" label={t(`account.tabs.${tab.key}`)} />
            ))}
          </Tabs>
          <Tabs value={idx} onChange={(_, v) => setParams({ tab: TABS[v].key }, { replace: true })} variant="scrollable" allowScrollButtonsMobile sx={{ display: { xs: 'flex', md: 'none' }, borderBottom: 1, borderColor: 'divider' }}>
            {TABS.map((tab) => (
              <Tab key={tab.key} label={t(`account.tabs.${tab.key}`)} />
            ))}
          </Tabs>
        </Grid>
        <Grid size={{ xs: 12, md: 9 }}>
          <Component />
        </Grid>
      </Grid>
    </Box>
  )
}
