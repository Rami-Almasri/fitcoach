import { useState } from 'react'
import { AppBar, BottomNavigation, BottomNavigationAction, Box, Drawer, IconButton, Paper, Stack, Toolbar, Tooltip, alpha, useMediaQuery, useTheme } from '@mui/material'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Sidebar, { SIDEBAR_COLLAPSED, SIDEBAR_WIDTH } from './Sidebar'
import { LanguageSwitcher, NotificationBell, ThemeToggle, UserMenu } from './TopBarControls'
import useNavItems, { isNavActive } from './useNavItems'
import BrandMark from '../../components/display/BrandMark'
import ErrorBoundary from '../../app/ErrorBoundary'
import { STORAGE_KEYS, storageGet, storageSet } from '../../utils/storage'

function MobileBottomNav({ nav }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const theme = useTheme()
  const items = useNavItems(nav)
    .flatMap((g) => g.items)
    .filter((i) => i.mobile)
    .slice(0, 5)
  if (items.length < 2) return null
  const active = items.find((i) => isNavActive(i.path, pathname))?.path ?? false
  return (
    <Paper
      component="nav"
      aria-label={t('shell.mainNavigation')}
      sx={{
        position: 'fixed',
        insetInline: 0,
        bottom: 0,
        zIndex: theme.zIndex.appBar,
        borderTop: `1px solid ${theme.fc.border}`,
        borderRadius: 0,
        bgcolor: alpha(theme.fc.surface.paper, 0.86),
        backdropFilter: 'blur(18px) saturate(160%)',
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      <BottomNavigation value={active} onChange={(_, v) => navigate(v)} showLabels>
        {items.map((i) => {
          const Icon = i.icon
          return (
            <BottomNavigationAction
              key={i.key}
              value={i.path}
              label={t(i.labelKey)}
              icon={
                <Box sx={{ px: 2, py: 0.4, borderRadius: 99, bgcolor: active === i.path ? alpha(theme.fc.brand.primary, 0.14) : 'transparent', transition: 'background-color .2s', display: 'flex' }}>
                  <Icon />
                </Box>
              }
              sx={{ minHeight: 56 }}
            />
          )
        })}
      </BottomNavigation>
    </Paper>
  )
}

/**
 * Shared portal shell: collapsible grouped sidebar (drawer on mobile), glassy sticky top bar
 * (search slot, language, theme, notifications, user menu), animated page outlet, optional mobile bottom nav.
 *
 * @param {object} props
 * @param {object[]} props.nav               Nav config (routes/nav/*.js).
 * @param {string} [props.portalLabel]       Shown in the sidebar header card.
 * @param {boolean} [props.bottomNav]        Mobile bottom navigation (player portal) using items with `mobile: true`.
 * @param {React.ReactNode} [props.searchSlot]  Global search component (rendered in the top bar).
 * @param {React.ReactNode} [props.topBarActions]  Extra top-bar buttons before the standard controls.
 * @param {number|string|false} [props.maxWidth=1440]  Content max width.
 */
export default function AppShell({ nav, portalLabel, bottomNav = false, searchSlot, topBarActions, maxWidth = 1440 }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const location = useLocation()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => storageGet(STORAGE_KEYS.sidebarCollapsed) === '1')
  const width = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_WIDTH
  const showBottomNav = bottomNav && !isDesktop

  const toggleCollapse = () => {
    storageSet(STORAGE_KEYS.sidebarCollapsed, collapsed ? null : '1')
    setCollapsed(!collapsed)
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{ position: 'absolute', insetInlineStart: 8, top: -48, zIndex: 9999, px: 2, py: 1, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 600, '&:focus': { top: 8 } }}
      >
        {t('shell.skipToContent')}
      </Box>

      {isDesktop ? (
        <Box
          component="aside"
          sx={{
            width,
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            height: '100vh',
            borderInlineEnd: `1px solid ${theme.fc.border}`,
            bgcolor: theme.fc.surface.paper,
            transition: `width .25s ${theme.fc.ease}`,
          }}
        >
          <Sidebar nav={nav} collapsed={collapsed} onToggleCollapse={toggleCollapse} portalLabel={portalLabel} />
        </Box>
      ) : (
        <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} PaperProps={{ sx: { width: 288, borderInlineEnd: `1px solid ${theme.fc.border}` } }}>
          <Sidebar nav={nav} onNavigate={() => setMobileOpen(false)} portalLabel={portalLabel} />
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          sx={{
            top: 0,
            borderBottom: `1px solid ${theme.fc.border}`,
            bgcolor: alpha(theme.palette.background.default, 0.72),
            backdropFilter: 'blur(16px) saturate(160%)',
            color: 'text.primary',
          }}
        >
          <Toolbar sx={{ minHeight: { xs: 60, md: 64 }, gap: 1, px: { xs: 1.5, md: 3 } }}>
            {!isDesktop && (
              <>
                {!showBottomNav && (
                  <Tooltip title={t('shell.openMenu')}>
                    <IconButton edge="start" onClick={() => setMobileOpen(true)} aria-label={t('shell.openMenu')}>
                      <MenuRoundedIcon />
                    </IconButton>
                  </Tooltip>
                )}
                {showBottomNav && (
                  <IconButton edge="start" onClick={() => setMobileOpen(true)} aria-label={t('shell.openMenu')} sx={{ p: 0.5 }}>
                    <BrandMark size={30} />
                  </IconButton>
                )}
              </>
            )}
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>{searchSlot}</Box>
            <Stack direction="row" spacing={0.25} alignItems="center">
              {topBarActions}
              <LanguageSwitcher />
              <ThemeToggle />
              <NotificationBell />
              <Box sx={{ width: 4 }} />
              <UserMenu />
            </Stack>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{ flex: 1, outline: 'none', px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 2.5, md: 4 }, pb: showBottomNav ? 'calc(88px + env(safe-area-inset-bottom))' : { xs: 4, md: 6 } }}
        >
          <Box key={location.pathname} sx={{ maxWidth: maxWidth || 'none', mx: 'auto', animation: `fcFadeUp .35s ${theme.fc.ease} both` }}>
            <ErrorBoundary resetKey={location.pathname} embedded>
              <Outlet />
            </ErrorBoundary>
          </Box>
        </Box>
      </Box>

      {showBottomNav && <MobileBottomNav nav={nav} />}
    </Box>
  )
}
