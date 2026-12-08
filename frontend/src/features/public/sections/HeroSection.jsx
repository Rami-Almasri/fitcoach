import { Box, Button, Container, Stack, Typography, alpha, keyframes, useTheme } from '@mui/material'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { flipInRtl } from '../../../components/rtl'
import { BrandBackdrop, DarkZone, INK, linkProps, useReducedMotion } from '../lib/ui'

const rise = keyframes`from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; }`
const bob = keyframes`0%,100% { transform: translateY(0); opacity: .5 } 50% { transform: translateY(8px); opacity: 1 }`

/** Splits the heading so the last sentence (or last word) gets the brand gradient. */
function splitHeading(text = '') {
  const parts = text.split(/(?<=[.!?؟])\s+/).filter(Boolean)
  if (parts.length > 1) return [parts.slice(0, -1).join(' '), parts[parts.length - 1]]
  const words = text.trim().split(/\s+/)
  if (words.length < 3) return [text, '']
  return [words.slice(0, -1).join(' '), words[words.length - 1]]
}

const isVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url || '')

/** Full-bleed hero: background media with gradient overlay (or animated brand gradient), giant headline, CTAs. */
export default function HeroSection({ data }) {
  const theme = useTheme()
  const reduced = useReducedMotion()
  const media = data.background_media_url
  const overlay = typeof data.overlay === 'number' ? data.overlay : 0.45
  const align = data.alignment || 'left'
  const center = align === 'center'
  const [lead, highlight] = splitHeading(data.heading)
  const anim = (delay) => (reduced ? {} : { animation: `${rise} .9s ${theme.fc.ease} ${delay}ms both` })

  return (
    <DarkZone>
      <Box component="section" sx={{ position: 'relative', minHeight: { xs: '88svh', md: '94vh' }, display: 'flex', alignItems: 'flex-end', color: '#fff', overflow: 'hidden', bgcolor: INK }}>
        {media ? (
          <Box aria-hidden sx={{ position: 'absolute', inset: 0 }}>
            {isVideo(media) ? (
              <Box component="video" src={media} autoPlay={!reduced} muted loop playsInline poster={data.background_media_thumbnail_url || undefined} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Box component="img" src={media} alt="" fetchpriority="high" sx={{ width: '100%', height: '100%', objectFit: 'cover', ...(reduced ? {} : { animation: `fcKen 24s ease-out both`, '@keyframes fcKen': { from: { transform: 'scale(1.12)' }, to: { transform: 'scale(1)' } } }) }} />
            )}
            <Box sx={{ position: 'absolute', inset: 0, bgcolor: alpha(INK, overlay) }} />
            <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${alpha(INK, 0.5)} 0%, transparent 30%, transparent 50%, ${alpha(INK, 0.92)} 100%)` }} />
            <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(${theme.direction === 'rtl' ? 270 : 90}deg, ${alpha(INK, 0.7)} 0%, transparent 65%)`, display: center ? 'none' : 'block' }} />
          </Box>
        ) : (
          <BrandBackdrop />
        )}
        <Container maxWidth="xl" sx={{ position: 'relative', pb: { xs: 9, md: 12 }, pt: { xs: 16, md: 20 } }}>
          <Box sx={{ maxWidth: center ? 1100 : 980, mx: center ? 'auto' : 0, marginInlineStart: align === 'right' ? 'auto' : undefined, textAlign: center ? 'center' : align === 'right' ? 'end' : 'start' }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: theme.fc.displayFont,
                fontWeight: 800,
                textTransform: 'uppercase',
                fontSize: { xs: 'clamp(3.1rem, 14vw, 4.5rem)', md: 'clamp(5rem, 8.4vw, 9rem)' },
                lineHeight: 0.86,
                letterSpacing: theme.direction === 'rtl' ? 0 : '-0.015em',
                textWrap: 'balance',
                ...anim(80),
              }}
            >
              {lead}
              {highlight && (
                <>
                  {' '}
                  <Box component="span" sx={{ display: 'inline', background: theme.fc.gradients.primary, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingInlineEnd: '0.04em' }}>
                    {highlight}
                  </Box>
                </>
              )}
            </Typography>
            {data.subheading && (
              <Typography sx={{ mt: { xs: 2.5, md: 3.5 }, fontSize: { xs: '1.0625rem', md: '1.3rem' }, lineHeight: 1.55, color: alpha('#fff', 0.8), maxWidth: 620, mx: center ? 'auto' : 0, marginInlineStart: align === 'right' ? 'auto' : undefined, ...anim(220) }}>
                {data.subheading}
              </Typography>
            )}
            {(data.cta_label || data.secondary_cta_label) && (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: { xs: 4, md: 5 }, justifyContent: center ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', ...anim(360) }}>
                {data.cta_label && data.cta_url && (
                  <Button size="large" variant="contained" {...linkProps(data.cta_url)} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ minHeight: 56, px: 4, fontSize: '1rem', boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.5) }}>
                    {data.cta_label}
                  </Button>
                )}
                {data.secondary_cta_label && data.secondary_cta_url && (
                  <Button size="large" variant="outlined" color="inherit" {...linkProps(data.secondary_cta_url)} sx={{ minHeight: 56, px: 4, fontSize: '1rem', borderColor: alpha('#fff', 0.35), backdropFilter: 'blur(8px)', '&:hover': { borderColor: '#fff', bgcolor: alpha('#fff', 0.08) } }}>
                    {data.secondary_cta_label}
                  </Button>
                )}
              </Stack>
            )}
          </Box>
        </Container>
        <Box aria-hidden sx={{ position: 'absolute', bottom: 24, insetInlineEnd: { xs: 20, md: 40 }, display: { xs: 'none', md: 'flex' }, flexDirection: 'column', alignItems: 'center', gap: 1, color: alpha('#fff', 0.6) }}>
          <Box sx={{ width: 1.5, height: 48, background: `linear-gradient(180deg, transparent, ${theme.fc.brand.primary})`, ...(reduced ? {} : { animation: `${bob} 2.2s ease-in-out infinite` }) }} />
        </Box>
      </Box>
    </DarkZone>
  )
}
