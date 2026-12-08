import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Button, Container, IconButton, Rating, Stack, Tooltip, Typography, alpha, keyframes, useMediaQuery, useTheme } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import InstagramIcon from '@mui/icons-material/Instagram'
import FacebookIcon from '@mui/icons-material/Facebook'
import XIcon from '@mui/icons-material/X'
import YouTubeIcon from '@mui/icons-material/YouTube'
import LinkedInIcon from '@mui/icons-material/LinkedIn'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import TelegramIcon from '@mui/icons-material/Telegram'
import PinterestIcon from '@mui/icons-material/Pinterest'
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded'
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { createAppTheme } from '../../../app/theme/createAppTheme'
import { useBranding } from '../../../app/theme/ThemeProvider'
import { flipInRtl } from '../../../components/rtl'
import { useHeaderOverlay } from './chrome'

/** Near-black canvas used for every hero / band so the brand colours pop in both theme modes. */
export const INK = '#0A0B0E'

/** `prefers-reduced-motion: reduce` */
export function useReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true })
}

/**
 * Props that turn a CMS url into a router link (internal `/path`), an anchor (`#id`) or an external link.
 * Spread onto MUI Button / Link / ButtonBase: `<Button {...linkProps(url)}>`.
 */
export function linkProps(url) {
  if (!url) return {}
  if (url.startsWith('/')) return { component: RouterLink, to: url }
  if (url.startsWith('#')) return { component: 'a', href: url }
  const external = /^https?:\/\//i.test(url)
  return { component: 'a', href: url, ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
}

/** Renders children with the dark variant of the gym theme (heroes, bands, CTA blocks). */
export function DarkZone({ children }) {
  return <ThemeProvider theme={useDarkTheme()}>{children}</ThemeProvider>
}

/** The dark variant of the current gym theme (the current theme itself when already dark). */
export function useDarkTheme() {
  const outer = useTheme()
  const { raw } = useBranding()
  const { i18n } = useTranslation()
  return useMemo(
    () => (outer.palette.mode === 'dark' ? outer : createAppTheme({ mode: 'dark', direction: outer.direction, language: i18n.language, branding: raw || {} })),
    [outer, raw, i18n.language],
  )
}

const drift = keyframes`
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  33%  { transform: translate3d(6%, -4%, 0) scale(1.08); }
  66%  { transform: translate3d(-4%, 5%, 0) scale(0.96); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
`

/** Animated abstract brand gradient (blurred blobs + grain + grid). Static when reduced motion is requested. */
export function BrandBackdrop({ intensity = 1 }) {
  const theme = useTheme()
  const { primary, secondary, accent } = theme.fc.brand
  const blob = (color, size, pos, delay) => ({
    position: 'absolute',
    width: size,
    height: size,
    borderRadius: '50%',
    background: `radial-gradient(circle at 50% 50%, ${alpha(color, 0.55 * intensity)} 0%, transparent 65%)`,
    filter: 'blur(40px)',
    ...pos,
    animation: `${drift} 22s ${theme.fc.ease} ${delay}s infinite`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  })
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', bgcolor: INK, pointerEvents: 'none' }}>
      <Box sx={blob(secondary, '70vmax', { top: '-35vmax', insetInlineEnd: '-20vmax' }, 0)} />
      <Box sx={blob(primary, '45vmax', { bottom: '-25vmax', insetInlineStart: '-12vmax' }, -7)} />
      <Box sx={blob(accent, '30vmax', { top: '30%', insetInlineStart: '45%' }, -14)} />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${alpha('#fff', 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${alpha('#fff', 0.035)} 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 40%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 40%, #000 30%, transparent 100%)',
        }}
      />
    </Box>
  )
}

/** Fades/slides children in when scrolled into view (instant with reduced motion). */
export function Reveal({ children, delay = 0, y = 24, sx, component }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (reduced || !ref.current || typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [reduced])
  return (
    <Box
      ref={ref}
      component={component}
      sx={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : `translateY(${y}px)`,
        transition: reduced ? 'none' : `opacity .7s cubic-bezier(.2,.8,.2,1) ${delay}ms, transform .7s cubic-bezier(.2,.8,.2,1) ${delay}ms`,
        ...sx,
      }}
    >
      {children}
    </Box>
  )
}

/** Small uppercase brand-coloured label with a leading bar. */
export function Eyebrow({ children, sx }) {
  const theme = useTheme()
  if (!children) return null
  return (
    <Typography
      variant="eyebrow"
      component="p"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main',
        '&::before': { content: '""', width: 28, height: 2, borderRadius: 2, bgcolor: 'currentColor' },
        ...sx,
      }}
    >
      {children}
    </Typography>
  )
}

/** Section heading block: eyebrow, display heading and lead paragraph. */
export function SectionHeading({ eyebrow, heading, subheading, align = 'left', action, sx }) {
  if (!heading && !subheading && !eyebrow) return null
  const center = align === 'center'
  return (
    <Stack
      direction={{ xs: 'column', md: action && !center ? 'row' : 'column' }}
      alignItems={{ xs: center ? 'center' : 'flex-start', md: action && !center ? 'flex-end' : center ? 'center' : 'flex-start' }}
      justifyContent="space-between"
      spacing={2}
      sx={{ mb: { xs: 4, md: 6 }, textAlign: center ? 'center' : 'start', ...sx }}
    >
      <Box sx={{ maxWidth: 760 }}>
        <Eyebrow>{eyebrow}</Eyebrow>
        {heading && (
          <Typography variant="display2" component="h2" sx={{ mt: eyebrow ? 1.5 : 0, textWrap: 'balance' }}>
            {heading}
          </Typography>
        )}
        {subheading && (
          <Typography color="text.secondary" sx={{ mt: 2, fontSize: { xs: '1rem', md: '1.125rem' }, lineHeight: 1.6, maxWidth: 640, mx: center ? 'auto' : 0 }}>
            {subheading}
          </Typography>
        )}
      </Box>
      {action}
    </Stack>
  )
}

/**
 * A website section with consistent rhythm. `tone`: default | sunken | dark.
 */
export function SectionShell({ id, tone = 'default', children, maxWidth = 'lg', py, sx }) {
  const theme = useTheme()
  const inner = (
    <Box
      component="section"
      id={id}
      sx={{
        position: 'relative',
        py: py ?? { xs: 8, md: 12 },
        bgcolor: tone === 'sunken' ? theme.fc.surface.sunken : tone === 'dark' ? INK : 'transparent',
        color: tone === 'dark' ? '#fff' : 'inherit',
        overflow: 'hidden',
        ...sx,
      }}
    >
      <Container maxWidth={maxWidth} sx={{ position: 'relative' }}>
        {children}
      </Container>
    </Box>
  )
  return tone === 'dark' ? <DarkZone>{inner}</DarkZone> : inner
}

/** Dark full-bleed band at the top of inner pages (the header floats over it). */
export function PageBand({ eyebrow, title, subtitle, children, media, compact = false }) {
  useHeaderOverlay(true)
  return (
    <DarkZone>
      <Box component="header" sx={{ position: 'relative', color: '#fff', overflow: 'hidden', pt: { xs: 14, md: 18 }, pb: compact ? { xs: 5, md: 7 } : { xs: 7, md: 10 } }}>
        <BrandBackdrop intensity={0.8} />
        {media}
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Reveal>
            <Eyebrow>{eyebrow}</Eyebrow>
            <Typography variant="display1" component="h1" sx={{ mt: eyebrow ? 2 : 0, maxWidth: 900, textWrap: 'balance' }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography sx={{ mt: 2.5, maxWidth: 620, fontSize: { xs: '1.0625rem', md: '1.1875rem' }, lineHeight: 1.6, color: alpha('#fff', 0.74) }}>
                {subtitle}
              </Typography>
            )}
          </Reveal>
          {children}
        </Container>
      </Box>
    </DarkZone>
  )
}

/** Read-only star rating with an accessible label. */
export function Stars({ value = 0, size = 'small', sx }) {
  const { t } = useTranslation()
  const theme = useTheme()
  return (
    <Rating
      value={Number(value) || 0}
      precision={0.5}
      readOnly
      size={size}
      aria-label={t('site.testimonials.rating', { rating: Number(value) || 0 })}
      sx={{ color: theme.fc.brand.accent, '& .MuiRating-iconEmpty': { color: alpha(theme.palette.text.primary, 0.2) }, ...sx }}
    />
  )
}

const SOCIAL_ICONS = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  twitter: XIcon,
  x: XIcon,
  youtube: YouTubeIcon,
  linkedin: LinkedInIcon,
  whatsapp: WhatsAppIcon,
  telegram: TelegramIcon,
  pinterest: PinterestIcon,
  tiktok: MusicNoteRoundedIcon,
}

/** Normalises a social value to a URL (WhatsApp numbers → wa.me). */
export function socialHref(key, value) {
  if (!value || typeof value !== 'string') return null
  if (/^https?:\/\//i.test(value)) return value
  if (key === 'whatsapp') {
    const digits = value.replace(/[^\d]/g, '')
    return digits ? `https://wa.me/${digits}` : null
  }
  return null
}

/** Round social icon buttons for `{ instagram: url, whatsapp: '+971…' }`. */
export function SocialIcons({ links, size = 40, sx }) {
  const theme = useTheme()
  const entries = Object.entries(links || {})
    .map(([k, v]) => [k, socialHref(k, v)])
    .filter(([, href]) => href)
  if (!entries.length) return null
  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={sx}>
      {entries.map(([key, href]) => {
        const Icon = SOCIAL_ICONS[key] || LanguageRoundedIcon
        const label = key.charAt(0).toUpperCase() + key.slice(1)
        return (
          <Tooltip key={key} title={label}>
            <IconButton
              component="a"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              sx={{
                width: size,
                height: size,
                color: 'inherit',
                border: `1px solid ${theme.fc.borderStrong}`,
                transition: 'all .2s',
                '&:hover': { bgcolor: theme.fc.brand.primary, color: theme.fc.brand.primaryContrast, borderColor: theme.fc.brand.primary, transform: 'translateY(-2px)' },
              }}
            >
              <Icon sx={{ fontSize: size * 0.48 }} />
            </IconButton>
          </Tooltip>
        )
      })}
    </Stack>
  )
}

export const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const todayKey = () => DAY_ORDER[(new Date().getDay() + 6) % 7]

/** Business hours table for `{ mon: ['05:30','23:00'], … }` (missing day → Closed); highlights today. */
export function BusinessHours({ hours, dense = false, sx }) {
  const { t } = useTranslation()
  const theme = useTheme()
  if (!hours || typeof hours !== 'object' || !Object.keys(hours).length) return null
  const today = todayKey()
  return (
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', ...sx }}>
      <tbody>
        {DAY_ORDER.map((d) => {
          const range = Array.isArray(hours[d]) && hours[d].length === 2 ? hours[d] : null
          const isToday = d === today
          return (
            <Box
              component="tr"
              key={d}
              sx={{ '& td': { py: dense ? 0.6 : 1.1, borderBottom: dense ? 'none' : `1px solid ${theme.fc.border}`, fontSize: dense ? '0.875rem' : '0.9375rem' }, fontWeight: isToday ? 700 : 400 }}
            >
              <Box component="td" sx={{ color: isToday ? 'text.primary' : 'text.secondary' }}>
                {t(`site.days.${d}`)}
                {isToday && (
                  <Box component="span" sx={{ marginInlineStart: 1, px: 0.75, py: 0.15, borderRadius: 1, fontSize: '0.6875rem', fontWeight: 700, bgcolor: alpha(theme.fc.brand.primary, 0.18), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'text.primary' }}>
                    {t('site.today')}
                  </Box>
                )}
              </Box>
              <Box component="td" className="fc-num" sx={{ textAlign: 'end', color: range ? 'text.primary' : 'text.disabled' }} dir="ltr">
                {range ? `${range[0]} – ${range[1]}` : t('site.closed')}
              </Box>
            </Box>
          )
        })}
      </tbody>
    </Box>
  )
}

/** Branded 404 used for unknown slugs (pages, coaches, posts, programs). */
export function SiteNotFound({ title }) {
  const { t } = useTranslation()
  useHeaderOverlay(true)
  const theme = useTheme()
  return (
    <DarkZone>
      <Box sx={{ position: 'relative', minHeight: '86vh', display: 'grid', placeItems: 'center', color: '#fff', overflow: 'hidden', pt: 12, pb: 8 }}>
        <BrandBackdrop intensity={0.7} />
        <Container maxWidth="md" sx={{ position: 'relative', textAlign: 'center' }}>
          <Typography
            aria-hidden
            sx={{
              fontFamily: theme.fc.displayFont,
              fontWeight: 800,
              fontSize: 'clamp(7rem, 26vw, 16rem)',
              lineHeight: 0.8,
              background: theme.fc.gradients.primary,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            {t('site.notFound.code')}
          </Typography>
          <Typography variant="display2" component="h1" sx={{ mt: 2 }}>
            {title || t('site.notFound.title')}
          </Typography>
          <Typography sx={{ mt: 2, color: alpha('#fff', 0.72), maxWidth: 480, mx: 'auto' }}>{t('site.notFound.text')}</Typography>
          <Stack direction="row" spacing={1.5} justifyContent="center" sx={{ mt: 4 }} flexWrap="wrap" useFlexGap>
            <Button size="large" variant="contained" component={RouterLink} to="/" endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
              {t('site.notFound.home')}
            </Button>
            <Button size="large" variant="outlined" color="inherit" component={RouterLink} to="/contact">
              {t('site.notFound.contact')}
            </Button>
          </Stack>
        </Container>
      </Box>
    </DarkZone>
  )
}

/** Error block with retry for public pages. */
export function SiteError({ onRetry }) {
  const { t } = useTranslation()
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 16, md: 20 }, textAlign: 'center' }}>
      <Typography variant="display3" component="h1">
        {t('site.error.title')}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5 }}>
        {t('site.error.text')}
      </Typography>
      {onRetry && (
        <Button variant="contained" sx={{ mt: 3 }} onClick={() => onRetry()}>
          {t('site.retry')}
        </Button>
      )}
    </Container>
  )
}

/** Initials avatar tile used when a coach has no photo. */
export function Monogram({ name = '', sx }) {
  const theme = useTheme()
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: `radial-gradient(120% 90% at 20% 0%, ${alpha(theme.fc.brand.secondary, 0.55)} 0%, transparent 60%), radial-gradient(100% 80% at 100% 100%, ${alpha(theme.fc.brand.primary, 0.35)} 0%, transparent 55%), ${INK}`,
        color: alpha('#fff', 0.92),
        fontFamily: theme.fc.displayFont,
        fontWeight: 800,
        fontSize: 'clamp(3rem, 8vw, 5rem)',
        letterSpacing: '0.02em',
        ...sx,
      }}
    >
      {initials}
    </Box>
  )
}
