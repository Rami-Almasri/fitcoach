import { Box, Button, Container, Stack, Typography, alpha, useTheme } from '@mui/material'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import { useBootstrap } from '../../app/BootstrapProvider'
import { useBranding } from '../../app/theme/ThemeProvider'
import { flipInRtl } from '../../components/rtl'
import usePageTitle from '../../hooks/usePageTitle'
import CmsPage from './CmsPage'
import { useHeaderOverlay } from './lib/chrome'
import { BrandBackdrop, DarkZone } from './lib/ui'

/** Fallback when the gym has no CMS home page (or the website module is off): a branded hero from bootstrap data. */
function FallbackLanding() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const { data } = useBootstrap()
  const { appName } = useBranding()
  useHeaderOverlay(true)
  usePageTitle(appName || t('public.title'))
  return (
    <DarkZone>
      <Box component="section" sx={{ position: 'relative', minHeight: '92vh', display: 'flex', alignItems: 'flex-end', color: '#fff', overflow: 'hidden' }}>
        <BrandBackdrop />
        <Container maxWidth="xl" sx={{ position: 'relative', pb: { xs: 9, md: 12 }, pt: 18 }}>
          <Typography variant="eyebrow" sx={{ color: theme.fc.brand.primary }}>
            {appName}
          </Typography>
          <Typography component="h1" sx={{ mt: 2, fontFamily: theme.fc.displayFont, fontWeight: 800, textTransform: 'uppercase', fontSize: { xs: 'clamp(3rem, 14vw, 4.5rem)', md: 'clamp(5rem, 8vw, 8.5rem)' }, lineHeight: 0.86, maxWidth: 1000 }}>
            {t('auth.brand.headline1')}{' '}
            <Box component="span" sx={{ background: theme.fc.gradients.primary, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              {t('auth.brand.headline2')}
            </Box>
          </Typography>
          <Typography sx={{ mt: 3, maxWidth: 560, fontSize: '1.2rem', color: alpha('#fff', 0.78) }}>{data?.gym?.description || t('auth.brand.tagline')}</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 5 }}>
            {isAuthenticated ? (
              <Button size="large" variant="contained" component={RouterLink} to={landingPathFor(user)} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
                {t('public.openApp')}
              </Button>
            ) : (
              <>
                <Button size="large" variant="contained" component={RouterLink} to={data?.registration_enabled ? '/register' : '/login'} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ minHeight: 56, px: 4 }}>
                  {data?.registration_enabled ? t('auth.getStarted') : t('auth.signIn')}
                </Button>
                {data?.registration_enabled && (
                  <Button size="large" variant="outlined" color="inherit" component={RouterLink} to="/login" sx={{ minHeight: 56, px: 4 }}>
                    {t('auth.signIn')}
                  </Button>
                )}
              </>
            )}
          </Stack>
        </Container>
      </Box>
    </DarkZone>
  )
}

/** `/` — the CMS home page (slug `home`), falling back to a branded landing when none is published. */
export default function HomePage() {
  return <CmsPage slug="home" notFound={<FallbackLanding />} />
}
