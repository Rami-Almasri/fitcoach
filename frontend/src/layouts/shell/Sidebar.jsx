import { Box, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Stack, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import KeyboardDoubleArrowLeftRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowLeftRounded'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import BrandMark from '../../components/display/BrandMark'
import { flipInRtl } from '../../components/rtl'
import { useBranding } from '../../app/theme/ThemeProvider'
import useNavItems, { isNavActive } from './useNavItems'

export const SIDEBAR_WIDTH = 264
export const SIDEBAR_COLLAPSED = 76

/**
 * Grouped navigation. `collapsed` shows icons only (with tooltips).
 * @param {{ nav: object[], collapsed?: boolean, onToggleCollapse?: () => void, onNavigate?: () => void, portalLabel?: string }} props
 */
export default function Sidebar({ nav, collapsed = false, onToggleCollapse, onNavigate, portalLabel }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const groups = useNavItems(nav)
  const { gymName, appName } = useBranding()
  const accent = theme.fc.brand.primary

  return (
    <Box component="nav" aria-label={t('shell.mainNavigation')} sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" justifyContent={collapsed ? 'center' : 'space-between'} sx={{ height: 68, px: collapsed ? 1 : 2.25, flexShrink: 0 }}>
        <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'text.primary', textDecoration: 'none', minWidth: 0, borderRadius: 2 }} aria-label={appName}>
          <BrandMark size={34} withName={!collapsed} />
        </Box>
        {onToggleCollapse && !collapsed && (
          <Tooltip title={t('shell.collapse')}>
            <IconButton size="small" onClick={onToggleCollapse} aria-label={t('shell.collapse')} sx={{ color: 'text.secondary' }}>
              <KeyboardDoubleArrowLeftRoundedIcon fontSize="small" sx={flipInRtl} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {!collapsed && (portalLabel || gymName) && (
        <Box sx={{ mx: 2, mb: 1, px: 1.5, py: 1.25, borderRadius: 3, border: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.sunken }}>
          <Typography variant="eyebrow" sx={{ color: 'primary.main', display: 'block' }}>
            {portalLabel}
          </Typography>
          {gymName && (
            <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.25 }} noWrap>
              {gymName}
            </Typography>
          )}
        </Box>
      )}

      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', px: collapsed ? 1 : 1.5, pb: 2 }}>
        {groups.map((g, gi) => (
          <Box key={g.titleKey} sx={{ mt: gi === 0 ? 1 : 2 }}>
            {!collapsed ? (
              <Typography variant="eyebrow" component="div" sx={{ px: 1.25, pb: 0.75, color: 'text.disabled' }}>
                {t(g.titleKey)}
              </Typography>
            ) : (
              gi > 0 && <Box sx={{ mx: 1.5, mb: 1, borderTop: 1, borderColor: 'divider' }} />
            )}
            <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              {g.items.map((item) => {
                const active = isNavActive(item.path, pathname)
                const Icon = item.icon
                const label = t(item.labelKey)
                const btn = (
                  <ListItemButton
                    key={item.key}
                    component={RouterLink}
                    to={item.path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      minHeight: 40,
                      px: collapsed ? 0 : 1.25,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      position: 'relative',
                      color: active ? 'text.primary' : 'text.secondary',
                      bgcolor: active ? alpha(accent, theme.palette.mode === 'dark' ? 0.1 : 0.16) : 'transparent',
                      '&:hover': { bgcolor: active ? alpha(accent, 0.14) : 'action.hover', color: 'text.primary' },
                      '&::before': active
                        ? { content: '""', position: 'absolute', insetInlineStart: collapsed ? 2 : -6, top: 10, bottom: 10, width: 3, borderRadius: 3, bgcolor: accent, boxShadow: `0 0 12px ${alpha(accent, 0.8)}` }
                        : undefined,
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: collapsed ? 0 : 34, color: active ? (theme.palette.mode === 'dark' ? accent : 'primary.main') : 'inherit', '& svg': { fontSize: 20 } }}>
                      {Icon && <Icon />}
                    </ListItemIcon>
                    {!collapsed && <ListItemText primary={label} primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: active ? 600 : 500, noWrap: true }} />}
                  </ListItemButton>
                )
                return collapsed ? (
                  <Tooltip key={item.key} title={label} placement={theme.direction === 'rtl' ? 'left' : 'right'}>
                    {btn}
                  </Tooltip>
                ) : (
                  btn
                )
              })}
            </List>
          </Box>
        ))}
      </Box>

      {collapsed && onToggleCollapse && (
        <Box sx={{ p: 1, display: 'flex', justifyContent: 'center', borderTop: 1, borderColor: 'divider' }}>
          <Tooltip title={t('shell.expand')} placement="right">
            <IconButton size="small" onClick={onToggleCollapse} aria-label={t('shell.expand')}>
              <KeyboardDoubleArrowLeftRoundedIcon fontSize="small" sx={{ transform: 'scaleX(-1)', '[dir="rtl"] &': { transform: 'none' } }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Box>
  )
}
