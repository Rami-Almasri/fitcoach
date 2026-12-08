import { useState } from 'react'
import { Badge, Box, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip, Typography } from '@mui/material'
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded'
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useThemeMode } from '../../app/theme/ThemeProvider'
import { useAuth, usePortal } from '../../app/AuthProvider'
import { useConfirm } from '../../app/ConfirmProvider'
import { SUPPORTED_LANGUAGES, setLanguage } from '../../i18n'
import { shellApi } from '../../api/shell'
import { isRouteRegistered } from '../../routes/registry'
import UserAvatar from '../../components/display/UserAvatar'

/** Light/dark toggle (long-term "system" choice lives in account preferences). */
export function ThemeToggle() {
  const { t } = useTranslation()
  const { resolvedMode, toggleMode } = useThemeMode()
  const label = resolvedMode === 'dark' ? t('theme.switchToLight') : t('theme.switchToDark')
  return (
    <Tooltip title={label}>
      <IconButton onClick={toggleMode} aria-label={label}>
        {resolvedMode === 'dark' ? <LightModeRoundedIcon fontSize="small" /> : <DarkModeRoundedIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  )
}

/** EN/AR switcher. */
export function LanguageSwitcher({ compact = true }) {
  const { t, i18n } = useTranslation()
  const [anchor, setAnchor] = useState(null)
  const current = SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language) || SUPPORTED_LANGUAGES[0]
  return (
    <>
      <Tooltip title={t('language.label')}>
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('language.label')} aria-haspopup="menu" sx={{ gap: 0.5, px: compact ? 1 : 1.25 }}>
          <TranslateRoundedIcon fontSize="small" />
          <Typography component="span" sx={{ fontSize: '0.75rem', fontWeight: 700 }}>
            {current.code.toUpperCase()}
          </Typography>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {SUPPORTED_LANGUAGES.map((l) => (
          <MenuItem
            key={l.code}
            selected={l.code === current.code}
            onClick={() => {
              setLanguage(l.code)
              setAnchor(null)
            }}
            lang={l.code}
          >
            <ListItemText primary={l.nativeName} secondary={l.name} />
            {l.code === current.code && <CheckRoundedIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}

/** Bell with unread count from GET /notifications/unread-count; hidden entirely if the endpoint fails. */
export function NotificationBell() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { current } = usePortal()
  const q = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: shellApi.unreadNotifications,
    retry: false,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  })
  if (!q.isSuccess) return null
  const target = current ? `/${current}/notifications` : null
  const canOpen = target && isRouteRegistered(target)
  const label = t('shell.notificationsCount', { count: q.data })
  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={canOpen ? () => navigate(target) : undefined}>
        <Badge badgeContent={q.data} color="error" max={99}>
          <NotificationsNoneRoundedIcon fontSize="small" />
        </Badge>
      </IconButton>
    </Tooltip>
  )
}

/** Avatar menu: profile, preferences, portal switcher (when several portals), logout. */
export function UserMenu() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { portals, current } = usePortal()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState(null)
  const base = `/${current || portals[0] || 'player'}`
  const go = (path) => {
    setAnchor(null)
    navigate(path)
  }
  const onLogout = async () => {
    setAnchor(null)
    if (await confirm({ title: t('auth.logoutConfirmTitle'), description: t('auth.logoutConfirmText'), confirmText: t('auth.logout') })) {
      await logout()
      navigate('/login', { replace: true })
    }
  }
  return (
    <>
      <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={t('shell.openUserMenu')} aria-haspopup="menu" sx={{ p: 0.5, borderRadius: '50%' }}>
        <UserAvatar user={user} size={32} />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 248, mt: 1 } } }}
      >
        <Box sx={{ px: 1.5, py: 1.25 }}>
          <UserAvatar user={user} size={38} showName />
        </Box>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={() => go(`${base}/account`)}>
          <ListItemIcon>
            <PersonOutlineRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('shell.profile')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => go(`${base}/account?tab=preferences`)}>
          <ListItemIcon>
            <TuneRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('shell.settings')}</ListItemText>
        </MenuItem>
        {portals.length > 1 && [
          <Divider key="d" sx={{ my: 0.5 }} />,
          <Typography key="h" variant="eyebrow" component="div" sx={{ px: 1.5, py: 0.75, color: 'text.disabled' }}>
            {t('shell.switchPortal')}
          </Typography>,
          ...portals.map((p) => (
            <MenuItem key={p} selected={p === current} onClick={() => go(`/${p}`)}>
              <ListItemIcon>
                <SwapHorizRoundedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>{t(`shell.portals.${p}`)}</ListItemText>
              {p === current && <CheckRoundedIcon fontSize="small" color="primary" />}
            </MenuItem>
          )),
        ]}
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={onLogout} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('auth.logout')}</ListItemText>
        </MenuItem>
      </Menu>
    </>
  )
}
