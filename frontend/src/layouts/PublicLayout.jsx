import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppBar, Box, Button, ButtonBase, Container, Divider, Drawer, Grid2 as Grid, IconButton, Link, Stack, Toolbar, Typography, alpha, useScrollTrigger, useTheme } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import BrandMark from '../components/display/BrandMark'
import { flipInRtl } from '../components/rtl'
import { LanguageSwitcher, ThemeToggle } from './shell/TopBarControls'
import { landingPathFor, useAuth } from '../app/AuthProvider'
import { useBootstrap } from '../app/BootstrapProvider'
import { useBranding } from '../app/theme/ThemeProvider'
import { useNavigation } from '../features/public/lib/api'
import { HEADER_HEIGHT, HeaderOverlayContext } from '../features/public/lib/chrome'
import { BusinessHours, DarkZone, INK, SocialIcons, useDarkTheme } from '../features/public/lib/ui'
import '../features/public/i18n'

/** Header + drawer links: CMS header pages, module pages (coaches/programs/blog/faq) slotted before "contact". */
function useSiteLinks(nav) {
  const { t } = useTranslation()
  return useMemo(() => {
    const modules = nav?.modules || {}
    const cms = (nav?.header || []).filter((i) => i.type !== 'home' && i.path !== '/').map((i) => ({ key: `p${i.id}`, label: i.label, to: i.path }))
    const mods = [
      modules.coaches && { key: 'coaches', label: t('site.nav.coaches'), to: '/coaches' },
      modules.programs && { key: 'programs', label: t('site.nav.programs'), to: '/programs' },
      modules.blog && { key: 'blog', label: t('site.nav.blog'), to: '/blog' },
      modules.faq && { key: 'faq', label: t('site.nav.faq'), to: '/faq' },
    ].filter(Boolean)
    const paths = new Set(cms.map((l) => l.to))
    const extra = mods.filter((m) => !paths.has(m.to))
    const contactIdx = cms.findIndex((l) => l.to === '/contact')
    if (contactIdx === -1) return [...cms, ...extra]
    return [...cms.slice(0, contactIdx), ...extra, ...cms.slice(contactIdx)]
  }, [nav, t])
}

function isActive(pathname, to) {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

function AuthButtons({ onNavigate, stacked = false }) {
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const { data } = useBootstrap()
  if (isAuthenticated) {
    return (
      <Button variant="contained" component={RouterLink} to={landingPathFor(user)} onClick={onNavigate} fullWidth={stacked} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
        {t('site.nav.openApp')}
      </Button>
    )
  }
  return (
    <Stack direction={stacked ? 'column' : 'row'} spacing={1} sx={{ width: stacked ? '100%' : 'auto' }}>
      <Button color="inherit" variant={stacked ? 'outlined' : 'text'} component={RouterLink} to="/login" onClick={onNavigate} fullWidth={stacked} size={stacked ? 'large' : 'medium'}>
        {t('site.nav.login')}
      </Button>
      {data?.registration_enabled ? (
        <Button variant="contained" component={RouterLink} to="/register" onClick={onNavigate} fullWidth={stacked} size={stacked ? 'large' : 'medium'}>
          {t('site.nav.join')}
        </Button>
      ) : null}
    </Stack>
  )
}

function SiteHeader({ overlay, links }) {
  const outer = useTheme()
  const dark = useDarkTheme()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { appName } = useBranding()
  const [open, setOpen] = useState(false)
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 24 })
  const transparent = overlay && !scrolled && !open
  const theme = transparent ? dark : outer
  const close = useCallback(() => setOpen(false), [])
  useEffect(close, [pathname, close])

  return (
    <ThemeProvider theme={theme}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          color: transparent ? '#fff' : 'text.primary',
          bgcolor: transparent ? 'transparent' : alpha(outer.palette.background.default, 0.82),
          backgroundImage: transparent ? `linear-gradient(180deg, ${alpha(INK, 0.55)} 0%, transparent 100%)` : 'none',
          backdropFilter: transparent ? 'none' : 'blur(18px) saturate(170%)',
          borderBottom: `1px solid ${transparent ? 'transparent' : outer.fc.border}`,
          transition: 'background-color .3s, border-color .3s, backdrop-filter .3s',
          '& .MuiIconButton-root': { color: 'inherit' },
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ minHeight: { xs: HEADER_HEIGHT.xs, md: HEADER_HEIGHT.md }, gap: { xs: 0.5, md: 1 } }}>
            <Box component={RouterLink} to="/" aria-label={appName} sx={{ color: 'inherit', textDecoration: 'none', borderRadius: 2, display: 'inline-flex', marginInlineEnd: { xs: 'auto', lg: 4 } }}>
              <BrandMark size={34} withName />
            </Box>
            <Box component="nav" aria-label={t('site.nav.main')} sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', gap: 0.5, marginInlineEnd: 'auto' }}>
              {links.map((l) => {
                const active = isActive(pathname, l.to)
                return (
                  <ButtonBase
                    key={l.key}
                    component={RouterLink}
                    to={l.to}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      position: 'relative',
                      px: 1.5,
                      py: 1,
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      letterSpacing: '0.01em',
                      color: active ? 'inherit' : alpha(transparent ? '#fff' : outer.palette.text.primary, 0.72),
                      transition: 'color .2s',
                      '&:hover': { color: 'inherit' },
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        insetInline: 12,
                        bottom: 2,
                        height: 2,
                        borderRadius: 2,
                        bgcolor: outer.fc.brand.primary,
                        transform: active ? 'scaleX(1)' : 'scaleX(0)',
                        transition: 'transform .25s',
                      },
                      '&:hover::after': { transform: 'scaleX(1)' },
                    }}
                  >
                    {l.label}
                  </ButtonBase>
                )
              })}
            </Box>
            <LanguageSwitcher />
            <ThemeToggle />
            <Box sx={{ display: { xs: 'none', sm: 'flex' }, marginInlineStart: 1 }}>
              <AuthButtons />
            </Box>
            <IconButton onClick={() => setOpen(true)} aria-label={t('site.nav.menu')} aria-expanded={open} aria-controls="site-drawer" sx={{ display: { lg: 'none' }, marginInlineStart: 0.5 }}>
              <MenuRoundedIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>
      <Drawer
        id="site-drawer"
        anchor="right"
        open={open}
        onClose={close}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, bgcolor: INK, color: '#fff', backgroundImage: 'none', border: 'none' } }}
      >
        <DarkZone>
          <Stack sx={{ height: '100%', p: 2.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
              <BrandMark size={32} withName />
              <IconButton onClick={close} aria-label={t('site.nav.closeMenu')} sx={{ color: '#fff' }}>
                <CloseRoundedIcon />
              </IconButton>
            </Stack>
            <Box component="nav" aria-label={t('site.nav.main')} sx={{ flex: 1, overflowY: 'auto' }}>
              {[{ key: 'home', label: t('site.nav.home'), to: '/' }, ...links].map((l, i) => {
                const active = isActive(pathname, l.to)
                return (
                  <ButtonBase
                    key={l.key}
                    component={RouterLink}
                    to={l.to}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      width: '100%',
                      justifyContent: 'space-between',
                      py: 1.5,
                      borderBottom: `1px solid ${alpha('#fff', 0.08)}`,
                      fontFamily: outer.fc.displayFont,
                      fontWeight: 800,
                      fontSize: '2rem',
                      textTransform: 'uppercase',
                      color: active ? outer.fc.brand.primary : '#fff',
                      animation: open ? `fcDrawerIn .45s ${i * 40}ms both` : 'none',
                      '@keyframes fcDrawerIn': { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
                      '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                    }}
                  >
                    {l.label}
                    <ArrowForwardRoundedIcon sx={{ opacity: 0.5, ...flipInRtl }} />
                  </ButtonBase>
                )
              })}
            </Box>
            <Box sx={{ pt: 3 }}>
              <AuthButtons onNavigate={close} stacked />
            </Box>
          </Stack>
        </DarkZone>
      </Drawer>
    </ThemeProvider>
  )
}

function FooterHeading({ children }) {
  return (
    <Typography variant="eyebrow" component="h2" sx={{ color: alpha('#fff', 0.5), display: 'block', mb: 2 }}>
      {children}
    </Typography>
  )
}

function FooterLink({ to, children }) {
  return (
    <Link component={RouterLink} to={to} underline="none" sx={{ color: alpha('#fff', 0.8), fontSize: '0.9375rem', py: 0.5, display: 'inline-block', transition: 'color .2s', '&:hover': { color: '#fff' } }}>
      {children}
    </Link>
  )
}

function SiteFooter({ nav }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { appName, gymName } = useBranding()
  const { data: boot } = useBootstrap()
  const contact = nav?.contact || {}
  const modules = nav?.modules || {}
  const explore = [
    ...(nav?.footer || []).map((i) => ({ key: `p${i.id}`, label: i.label, to: i.path })),
    modules.coaches && { key: 'coaches', label: t('site.nav.coaches'), to: '/coaches' },
    modules.programs && { key: 'programs', label: t('site.nav.programs'), to: '/programs' },
    modules.blog && { key: 'blog', label: t('site.nav.blog'), to: '/blog' },
    modules.faq && { key: 'faq', label: t('site.nav.faq'), to: '/faq' },
    modules.exercises !== false && { key: 'exercises', label: t('site.nav.exercises'), to: '/exercises' },
    modules.exercises !== false && { key: 'muscles', label: t('site.nav.muscles'), to: '/muscles' },
  ].filter(Boolean)
  const seen = new Set()
  const exploreUnique = explore.filter((l) => (seen.has(l.to) ? false : seen.add(l.to)))
  const description = nav?.site?.default_description || boot?.gym?.description
  const address = [contact.address, contact.city, contact.country].filter(Boolean).join(', ')
  const name = gymName || appName

  return (
    <DarkZone>
      <Box component="footer" sx={{ position: 'relative', bgcolor: INK, color: '#fff', overflow: 'hidden', pt: { xs: 8, md: 11 }, pb: 4 }}>
        <Box aria-hidden sx={{ position: 'absolute', insetInline: 0, top: 0, height: '1px', background: `linear-gradient(90deg, transparent, ${alpha(theme.fc.brand.primary, 0.6)}, transparent)` }} />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Grid container spacing={{ xs: 5, md: 4 }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <BrandMark size={36} withName />
              {description && <Typography sx={{ mt: 2.5, color: alpha('#fff', 0.62), maxWidth: 340, lineHeight: 1.7 }}>{description}</Typography>}
              <SocialIcons links={nav?.social_links} sx={{ mt: 3 }} />
            </Grid>
            {exploreUnique.length > 0 && (
              <Grid size={{ xs: 6, md: 2 }}>
                <FooterHeading>{t('site.footer.explore')}</FooterHeading>
                <Stack alignItems="flex-start">
                  {exploreUnique.map((l) => (
                    <FooterLink key={l.key} to={l.to}>
                      {l.label}
                    </FooterLink>
                  ))}
                </Stack>
              </Grid>
            )}
            {(nav?.legal || []).length > 0 && (
              <Grid size={{ xs: 6, md: 2 }}>
                <FooterHeading>{t('site.footer.legal')}</FooterHeading>
                <Stack alignItems="flex-start">
                  {nav.legal.map((l) => (
                    <FooterLink key={l.id} to={l.path}>
                      {l.label}
                    </FooterLink>
                  ))}
                </Stack>
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              {(contact.email || contact.phone || address) && (
                <>
                  <FooterHeading>{t('site.footer.contact')}</FooterHeading>
                  <Stack spacing={1.25} sx={{ mb: 3.5 }}>
                    {contact.email && (
                      <Link href={`mailto:${contact.email}`} underline="hover" sx={{ color: alpha('#fff', 0.85), display: 'flex', gap: 1.25, alignItems: 'center' }}>
                        <MailOutlineRoundedIcon fontSize="small" sx={{ color: theme.fc.brand.primary }} /> {contact.email}
                      </Link>
                    )}
                    {contact.phone && (
                      <Link href={`tel:${contact.phone.replace(/\s+/g, '')}`} underline="hover" sx={{ color: alpha('#fff', 0.85), display: 'flex', gap: 1.25, alignItems: 'center' }}>
                        <PhoneRoundedIcon fontSize="small" sx={{ color: theme.fc.brand.primary }} /> <span dir="ltr">{contact.phone}</span>
                      </Link>
                    )}
                    {address && (
                      <Typography sx={{ color: alpha('#fff', 0.85), display: 'flex', gap: 1.25, alignItems: 'center' }}>
                        <PlaceRoundedIcon fontSize="small" sx={{ color: theme.fc.brand.primary }} /> {address}
                      </Typography>
                    )}
                  </Stack>
                </>
              )}
              {contact.business_hours && Object.keys(contact.business_hours).length > 0 && (
                <>
                  <FooterHeading>{t('site.footer.hours')}</FooterHeading>
                  <BusinessHours hours={contact.business_hours} dense />
                </>
              )}
            </Grid>
          </Grid>
          <Typography
            aria-hidden
            sx={{
              mt: { xs: 6, md: 8 },
              fontFamily: theme.fc.displayFont,
              fontWeight: 800,
              textTransform: 'uppercase',
              fontSize: 'clamp(3rem, 13vw, 11rem)',
              lineHeight: 0.8,
              letterSpacing: '-0.02em',
              color: 'transparent',
              WebkitTextStroke: `1px ${alpha('#fff', 0.14)}`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'clip',
              userSelect: 'none',
            }}
          >
            {appName || name}
          </Typography>
          <Divider sx={{ borderColor: alpha('#fff', 0.08), mt: 3, mb: 3 }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
            <Typography variant="body2" sx={{ color: alpha('#fff', 0.55) }}>
              © {new Date().getFullYear()} {name}. {t('site.footer.rights')}
            </Typography>
            <Button
              size="small"
              color="inherit"
              onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
              endIcon={<ArrowUpwardRoundedIcon fontSize="small" />}
              sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' }, color: alpha('#fff', 0.7) }}
            >
              {t('site.footer.backToTop')}
            </Button>
          </Stack>
        </Container>
      </Box>
    </DarkZone>
  )
}

/**
 * Public website shell: transparent-to-solid sticky header with CMS navigation, mobile drawer and a rich footer,
 * all driven by `GET /public/navigation` + bootstrap branding.
 */
export default function PublicLayout() {
  const { t } = useTranslation()
  const { data: nav } = useNavigation()
  const links = useSiteLinks(nav)
  const [overlay, setOverlay] = useState(false)
  const ctx = useMemo(() => ({ setOverlay }), [])
  return (
    <HeaderOverlayContext.Provider value={ctx}>
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
        <Box
          component="a"
          href="#main"
          sx={{ position: 'absolute', insetInlineStart: 16, top: -60, zIndex: 2000, px: 2, py: 1, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700, textDecoration: 'none', '&:focus': { top: 12 } }}
        >
          {t('site.nav.skip')}
        </Box>
        <SiteHeader overlay={overlay} links={links} />
        <Box component="main" id="main" tabIndex={-1} sx={{ flex: 1, outline: 'none', pt: overlay ? 0 : { xs: `${HEADER_HEIGHT.xs}px`, md: `${HEADER_HEIGHT.md}px` } }}>
          <Outlet />
        </Box>
        <SiteFooter nav={nav} />
      </Box>
    </HeaderOverlayContext.Provider>
  )
}
