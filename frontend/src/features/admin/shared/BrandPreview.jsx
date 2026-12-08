import { useMemo } from 'react'
import { Box, Button, Stack, Typography, alpha } from '@mui/material'
import { ThemeProvider, useTheme } from '@mui/material/styles'
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import { useTranslation } from 'react-i18next'
import { createAppTheme } from '../../../app/theme/createAppTheme'
import { isHexColor } from '../../../utils/color'
import RingProgress from '../../../components/display/RingProgress'

function Shell({ appName, logoUrl }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const b = theme.fc.brand
  const nav = [
    { icon: SpaceDashboardRoundedIcon, label: t('nav.dashboard'), active: true },
    { icon: GroupsRoundedIcon, label: t('nav.players') },
    { icon: FitnessCenterRoundedIcon, label: t('nav.workouts') },
    { icon: InsightsRoundedIcon, label: t('nav.analytics') },
  ]
  return (
    <Box sx={{ display: 'flex', height: 260, borderRadius: 3, overflow: 'hidden', border: `1px solid ${theme.fc.borderStrong}`, bgcolor: theme.fc.surface.base, color: 'text.primary', fontFamily: theme.typography.fontFamily }}>
      <Box sx={{ width: 120, flexShrink: 0, p: 1.25, borderInlineEnd: `1px solid ${theme.fc.border}`, bgcolor: theme.fc.surface.paper, display: { xs: 'none', sm: 'block' } }}>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 1.5 }}>
          {logoUrl ? (
            <Box component="img" src={logoUrl} alt="" sx={{ width: 20, height: 20, borderRadius: 1, objectFit: 'cover' }} />
          ) : (
            <Box sx={{ width: 20, height: 20, borderRadius: 1, background: theme.fc.gradients.primary, color: b.primaryContrast, display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 800 }}>
              {(appName || 'F').charAt(0).toUpperCase()}
            </Box>
          )}
          <Typography sx={{ fontSize: 11, fontWeight: 800 }} noWrap>
            {appName || 'FitCoach'}
          </Typography>
        </Stack>
        {nav.map((n) => (
          <Stack key={n.label} direction="row" alignItems="center" spacing={0.75} sx={{ px: 0.75, py: 0.6, mb: 0.25, borderRadius: 1.25, fontSize: 10, fontWeight: 600, color: n.active ? 'text.primary' : 'text.secondary', bgcolor: n.active ? alpha(b.primary, 0.14) : 'transparent', position: 'relative' }}>
            {n.active && <Box sx={{ position: 'absolute', insetInlineStart: -10, top: 4, bottom: 4, width: 3, borderRadius: 2, bgcolor: b.primary }} />}
            <n.icon sx={{ fontSize: 13, color: n.active ? 'primary.main' : 'inherit' }} />
            <span>{n.label}</span>
          </Stack>
        ))}
      </Box>
      <Box sx={{ flex: 1, p: 1.5, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <Box sx={{ p: 1.5, borderRadius: 2, background: theme.fc.gradients.hero, border: `1px solid ${alpha(b.secondary, 0.25)}` }}>
          <Typography sx={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'primary.main' }}>{t('admin.branding.previewEyebrow')}</Typography>
          <Typography sx={{ fontFamily: theme.fc.displayFont, fontSize: 22, fontWeight: 800, textTransform: 'uppercase', lineHeight: 1 }}>{t('admin.branding.previewTitle')}</Typography>
        </Box>
        <Stack direction="row" spacing={1.25} sx={{ flex: 1, minHeight: 0 }}>
          <Box sx={{ flex: 1, p: 1.25, borderRadius: 2, bgcolor: theme.fc.surface.paper, border: `1px solid ${theme.fc.border}` }}>
            <Typography sx={{ fontSize: 9, color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>{t('admin.branding.previewStat')}</Typography>
            <Typography sx={{ fontFamily: theme.fc.displayFont, fontSize: 28, fontWeight: 700, lineHeight: 1.1 }}>12,480</Typography>
            <Stack direction="row" spacing={0.5} sx={{ mt: 1 }}>
              {[40, 65, 50, 80, 72, 95].map((h, i) => (
                <Box key={i} sx={{ flex: 1, height: 34, display: 'flex', alignItems: 'flex-end' }}>
                  <Box sx={{ width: '100%', height: `${h}%`, borderRadius: 0.75, bgcolor: i === 5 ? b.primary : alpha(b.secondary, 0.45) }} />
                </Box>
              ))}
            </Stack>
          </Box>
          <Box sx={{ width: 96, p: 1, borderRadius: 2, bgcolor: theme.fc.surface.paper, border: `1px solid ${theme.fc.border}`, display: { xs: 'none', md: 'grid' }, placeItems: 'center' }}>
            <RingProgress value={76} size={70} thickness={7} />
          </Box>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button size="small" variant="contained" startIcon={<BoltRoundedIcon />} sx={{ fontSize: 11, py: 0.25 }}>
            {t('admin.branding.previewCta')}
          </Button>
          <Button size="small" variant="outlined" color="secondary" sx={{ fontSize: 11, py: 0.25 }}>
            {t('common.view')}
          </Button>
          <Box sx={{ marginInlineStart: 'auto', width: 10, height: 10, mt: 1, borderRadius: '50%', bgcolor: b.accent, boxShadow: `0 0 0 4px ${alpha(b.accent, 0.2)}` }} />
        </Stack>
      </Box>
    </Box>
  )
}

/**
 * Live preview of the app shell with the given branding, rendered in a nested theme.
 * @param {{ branding: { primary_color?, secondary_color?, accent_color?, app_name?, font_family? }, logoUrl?: string, modes?: ('light'|'dark')[] }} props
 */
export default function BrandPreview({ branding = {}, logoUrl, modes = ['dark', 'light'] }) {
  const outer = useTheme()
  const { t, i18n } = useTranslation()
  const clean = {
    primary_color: isHexColor(branding.primary_color) ? branding.primary_color : undefined,
    secondary_color: isHexColor(branding.secondary_color) ? branding.secondary_color : undefined,
    accent_color: isHexColor(branding.accent_color) ? branding.accent_color : undefined,
    font_family: branding.font_family || null,
  }
  const key = JSON.stringify(clean)
  const themes = useMemo(
    () => modes.map((mode) => ({ mode, theme: createAppTheme({ mode, direction: outer.direction, language: i18n.language, branding: clean }) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, outer.direction, i18n.language, modes.join()],
  )
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: modes.length > 1 ? '1fr 1fr' : '1fr' }, gap: 2 }}>
      {themes.map(({ mode, theme }) => (
        <Box key={mode}>
          <Typography variant="eyebrow" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {t(`theme.${mode}`)}
          </Typography>
          <ThemeProvider theme={theme}>
            <Shell appName={branding.app_name} logoUrl={logoUrl} />
          </ThemeProvider>
        </Box>
      ))}
    </Box>
  )
}
