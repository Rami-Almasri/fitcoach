import { Box, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import BrandMark from '../components/display/BrandMark'
import { LanguageSwitcher, ThemeToggle } from './shell/TopBarControls'
import { useBranding } from '../app/theme/ThemeProvider'

/** Abstract athletic visual: concentric performance rings, pace lines and a heart-rate trace (pure SVG). */
function BrandVisual() {
  const theme = useTheme()
  const p = theme.fc.brand.primary
  const s = theme.fc.brand.secondary
  const a = theme.fc.brand.accent
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg width="100%" height="100%" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="av-glow1" cx="80%" cy="10%" r="70%">
            <stop offset="0%" stopColor={s} stopOpacity="0.55" />
            <stop offset="100%" stopColor={s} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="av-glow2" cx="10%" cy="100%" r="60%">
            <stop offset="0%" stopColor={p} stopOpacity="0.28" />
            <stop offset="100%" stopColor={p} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="av-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p} />
            <stop offset="100%" stopColor={a} />
          </linearGradient>
          <pattern id="av-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="#fff" strokeOpacity="0.045" />
          </pattern>
        </defs>
        <rect width="800" height="900" fill="#07080A" />
        <rect width="800" height="900" fill="url(#av-grid)" />
        <rect width="800" height="900" fill="url(#av-glow1)" />
        <rect width="800" height="900" fill="url(#av-glow2)" />
        <g transform="translate(560 330)" fill="none" strokeLinecap="round">
          <circle r="230" stroke="#fff" strokeOpacity="0.06" strokeWidth="26" />
          <circle r="230" stroke="url(#av-ring)" strokeWidth="26" strokeDasharray="1100 1445" transform="rotate(-90)">
            <animate attributeName="stroke-dasharray" from="0 1445" to="1100 1445" dur="1.6s" fill="freeze" />
          </circle>
          <circle r="180" stroke="#fff" strokeOpacity="0.06" strokeWidth="18" />
          <circle r="180" stroke={s} strokeWidth="18" strokeDasharray="760 1131" transform="rotate(-90)" opacity="0.9">
            <animate attributeName="stroke-dasharray" from="0 1131" to="760 1131" dur="1.9s" fill="freeze" />
          </circle>
          <circle r="140" stroke="#fff" strokeOpacity="0.06" strokeWidth="12" />
          <circle r="140" stroke={a} strokeWidth="12" strokeDasharray="420 880" transform="rotate(-90)" opacity="0.85">
            <animate attributeName="stroke-dasharray" from="0 880" to="420 880" dur="2.2s" fill="freeze" />
          </circle>
        </g>
        <path d="M0 110 H120 L145 60 L170 160 L200 20 L230 120 L250 110 H330 L350 80 L370 135 L390 110 H800" fill="none" stroke={p} strokeWidth="3" strokeLinejoin="round" opacity="0.9" />
        <path d="M0 110 H120 L145 60 L170 160 L200 20 L230 120 L250 110 H330 L350 80 L370 135 L390 110 H800" fill="none" stroke={p} strokeWidth="12" strokeLinejoin="round" opacity="0.12" />
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={-100 + i * 60} y1="900" x2={260 + i * 60} y2="420" stroke="#fff" strokeOpacity={0.05 - i * 0.008} strokeWidth="2" />
        ))}
      </svg>
    </Box>
  )
}

/**
 * Split-screen auth layout: form panel + bold brand panel (hidden below md; a compact brand header is shown instead).
 * Child routes render the form card content.
 */
export default function AuthLayout() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { appName, gymName } = useBranding()
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(440px, 1fr) 1.1fr' }, bgcolor: 'background.default' }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', px: { xs: 2.5, sm: 6, lg: 10 }, py: 3 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box component={RouterLink} to="/" sx={{ color: 'text.primary', textDecoration: 'none', borderRadius: 2 }} aria-label={appName}>
            <BrandMark size={34} withName />
          </Box>
          <Stack direction="row" spacing={0.5}>
            <LanguageSwitcher />
            <ThemeToggle />
          </Stack>
        </Stack>
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', py: 5 }}>
          <Box sx={{ width: '100%', maxWidth: 420, mx: 'auto', animation: `fcFadeUp .45s ${theme.fc.ease} both` }}>
            <Outlet />
          </Box>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          © {new Date().getFullYear()} {gymName || appName}
        </Typography>
      </Box>

      <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', m: 1.5, borderRadius: 6, overflow: 'hidden', border: `1px solid ${alpha('#fff', 0.06)}`, color: '#F2F4F7' }}>
        <BrandVisual />
        <Stack sx={{ position: 'relative', height: '100%', p: { md: 5, lg: 7 }, justifyContent: 'flex-end' }}>
          <Typography variant="eyebrow" sx={{ color: theme.fc.brand.primary, mb: 2 }}>
            {t('auth.brand.eyebrow')}
          </Typography>
          <Typography variant="display1" component="p" sx={{ color: '#F2F4F7', maxWidth: 560 }}>
            {t('auth.brand.headline1')}
            <br />
            <Box component="span" sx={{ background: theme.fc.gradients.primary, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              {t('auth.brand.headline2')}
            </Box>
          </Typography>
          <Typography sx={{ mt: 2.5, maxWidth: 440, color: alpha('#F2F4F7', 0.72), fontSize: '1rem' }}>{t('auth.brand.tagline')}</Typography>
          <Stack direction="row" spacing={4} sx={{ mt: 5 }}>
            {['train', 'track', 'progress'].map((k) => (
              <Box key={k}>
                <Typography sx={{ fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: '1.5rem', textTransform: 'uppercase', lineHeight: 1 }}>{t(`auth.brand.pillars.${k}.title`)}</Typography>
                <Typography variant="caption" sx={{ color: alpha('#F2F4F7', 0.6) }}>
                  {t(`auth.brand.pillars.${k}.text`)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Box>
    </Box>
  )
}
