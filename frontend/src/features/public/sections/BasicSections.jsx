import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Button, ButtonBase, Container, Dialog, Grid2 as Grid, IconButton, Typography, alpha, useTheme } from '@mui/material'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import { useTranslation } from 'react-i18next'
import MarkdownView from '../../../components/display/MarkdownView'
import { flipInRtl } from '../../../components/rtl'
import { featureIcon } from '../components/featureIcons'
import { BrandBackdrop, DarkZone, INK, Reveal, SectionHeading, SectionShell, linkProps, useReducedMotion } from '../lib/ui'

/** Article-grade typography for markdown bodies. */
export const proseSx = (theme) => ({
  fontSize: { xs: '1.0625rem', md: '1.125rem' },
  lineHeight: 1.8,
  '& h1, & h2, & h3': { fontFamily: theme.fc.displayFont, textTransform: 'uppercase', fontWeight: 800, lineHeight: 1, mt: 5, mb: 2 },
  '& h1': { fontSize: '2.5rem' },
  '& h2': { fontSize: { xs: '1.875rem', md: '2.25rem' } },
  '& h3': { fontSize: '1.5rem' },
  '& p': { my: 2, fontSize: 'inherit', lineHeight: 'inherit' },
  '& ul, & ol': { paddingInlineStart: 3, my: 2, '& li': { my: 1, fontSize: 'inherit', '&::marker': { color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : theme.palette.primary.main, fontWeight: 700 } } },
  '& blockquote': {
    my: 4,
    mx: 0,
    py: 1,
    paddingInlineStart: 3,
    borderInlineStart: `4px solid ${theme.fc.brand.primary}`,
    fontSize: '1.25rem',
    fontWeight: 600,
    fontStyle: 'normal',
    color: 'text.primary',
  },
  '& a': { color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : theme.palette.primary.main, fontWeight: 600 },
  '& strong': { color: 'text.primary' },
  '& > *:first-of-type': { mt: 0 },
})

export function TextSection({ data, tone }) {
  const theme = useTheme()
  return (
    <SectionShell tone={tone} maxWidth="md">
      <Reveal>
        {data.heading && (
          <Typography variant="display2" component="h2" sx={{ mb: 3 }}>
            {data.heading}
          </Typography>
        )}
        <Box sx={{ ...proseSx(theme), color: 'text.secondary' }}>
          <MarkdownView source={data.body || ''} />
        </Box>
      </Reveal>
    </SectionShell>
  )
}

export function ImageSection({ data, tone }) {
  const theme = useTheme()
  if (!data.media_url) return null
  const img = (
    <Box component="img" src={data.media_url} alt={data.alt || ''} loading="lazy" sx={{ display: 'block', width: '100%', height: 'auto', borderRadius: `${theme.fc.radius.xl}px`, border: `1px solid ${theme.fc.border}` }} />
  )
  return (
    <SectionShell tone={tone} py={{ xs: 6, md: 8 }}>
      <Reveal>
        <Box component="figure" sx={{ m: 0 }}>
          {data.link_url ? (
            <Box {...linkProps(data.link_url)} sx={{ display: 'block', borderRadius: `${theme.fc.radius.xl}px`, '&:focus-visible': { boxShadow: theme.fc.focusRing } }}>
              {img}
            </Box>
          ) : (
            img
          )}
          {data.caption && (
            <Typography component="figcaption" variant="body2" color="text.secondary" sx={{ mt: 1.5, textAlign: 'center' }}>
              {data.caption}
            </Typography>
          )}
        </Box>
      </Reveal>
    </SectionShell>
  )
}

/** YouTube / Vimeo → privacy-friendly embed URL. */
export function embedUrl(url) {
  if (!url) return null
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`
  return null
}

function ytThumb(url) {
  const yt = url?.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)
  return yt ? `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` : null
}

export function VideoSection({ data, tone }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const embed = embedUrl(data.video_url)
  const poster = data.poster_media_url || ytThumb(data.video_url)
  if (!embed && !data.media_url) return null
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} align="center" />
      <Reveal>
        <Box component="figure" sx={{ m: 0 }}>
          <Box sx={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: `${theme.fc.radius.xl}px`, overflow: 'hidden', bgcolor: INK, border: `1px solid ${theme.fc.border}` }}>
            {data.media_url ? (
              <Box component="video" src={data.media_url} poster={poster || undefined} controls preload="metadata" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : playing ? (
              <Box component="iframe" src={embed} title={data.heading || data.caption || 'Video'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
            ) : (
              <ButtonBase onClick={() => setPlaying(true)} aria-label={t('site.video.play')} sx={{ position: 'absolute', inset: 0, '&:hover .fc-play': { transform: 'scale(1.08)' } }}>
                {poster ? <Box component="img" src={poster} alt="" loading="lazy" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : <BrandBackdrop intensity={0.7} />}
                <Box sx={{ position: 'absolute', inset: 0, bgcolor: alpha(INK, 0.35) }} />
                <Box className="fc-play" sx={{ position: 'relative', width: { xs: 72, md: 96 }, height: { xs: 72, md: 96 }, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: theme.fc.brand.primary, color: theme.fc.brand.primaryContrast, boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.6), transition: 'transform .3s' }}>
                  <PlayArrowRoundedIcon sx={{ fontSize: { xs: 40, md: 52 } }} />
                </Box>
              </ButtonBase>
            )}
          </Box>
          {data.caption && (
            <Typography component="figcaption" variant="body2" color="text.secondary" sx={{ mt: 1.5, textAlign: 'center' }}>
              {data.caption}
            </Typography>
          )}
        </Box>
      </Reveal>
    </SectionShell>
  )
}

export function CtaSection({ data }) {
  const theme = useTheme()
  const style = data.style || 'primary'
  const bg =
    style === 'secondary'
      ? theme.fc.gradients.secondary
      : style === 'accent'
        ? `radial-gradient(80% 140% at 100% 0%, ${alpha(theme.fc.brand.accent, 0.55)} 0%, transparent 60%), radial-gradient(70% 120% at 0% 100%, ${alpha(theme.fc.brand.secondary, 0.5)} 0%, transparent 60%), ${INK}`
        : theme.fc.gradients.primary
  const fg = style === 'primary' ? theme.fc.brand.primaryContrast : style === 'secondary' ? theme.fc.brand.secondaryContrast : '#fff'
  return (
    <Box component="section" sx={{ py: { xs: 6, md: 10 } }}>
      <Container maxWidth="lg">
        <Reveal>
          <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: { xs: `${theme.fc.radius.xl}px`, md: '32px' }, background: bg, color: fg, px: { xs: 3, sm: 5, md: 8 }, py: { xs: 6, md: 9 } }}>
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                insetInlineEnd: { xs: -60, md: -40 },
                top: '50%',
                transform: 'translateY(-50%)',
                width: { xs: 260, md: 420 },
                height: { xs: 260, md: 420 },
                borderRadius: '50%',
                border: `2px solid ${alpha(fg, 0.15)}`,
                boxShadow: `0 0 0 40px ${alpha(fg, 0.05)}, 0 0 0 90px ${alpha(fg, 0.035)}`,
              }}
            />
            <Grid container spacing={4} alignItems="center" sx={{ position: 'relative' }}>
              <Grid size={{ xs: 12, md: 8 }}>
                <Typography variant="display1" component="h2" sx={{ fontSize: { xs: '2.5rem', md: '4rem' }, textWrap: 'balance' }}>
                  {data.heading}
                </Typography>
                {data.text && <Typography sx={{ mt: 2, fontSize: { xs: '1.0625rem', md: '1.25rem' }, opacity: 0.85, maxWidth: 560 }}>{data.text}</Typography>}
              </Grid>
              <Grid size={{ xs: 12, md: 4 }} sx={{ display: 'flex', justifyContent: { md: 'flex-end' } }}>
                {data.button_label && data.button_url && (
                  <Button
                    size="large"
                    {...linkProps(data.button_url)}
                    endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}
                    sx={{ minHeight: 60, px: 4.5, fontSize: '1.0625rem', bgcolor: style === 'accent' ? theme.fc.brand.primary : INK, color: style === 'accent' ? theme.fc.brand.primaryContrast : '#fff', '&:hover': { bgcolor: style === 'accent' ? theme.fc.brand.primary : alpha(INK, 0.85), transform: 'translateY(-2px)' } }}
                  >
                    {data.button_label}
                  </Button>
                )}
              </Grid>
            </Grid>
          </Box>
        </Reveal>
      </Container>
    </Box>
  )
}

export function FeaturesSection({ data, tone }) {
  const theme = useTheme()
  const items = data.items || []
  if (!items.length) return null
  const cols = items.length % 3 === 0 && items.length !== 6 ? 4 : items.length === 2 ? 6 : 3
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} subheading={data.subheading} />
      <Grid container spacing={{ xs: 2, md: 2.5 }}>
        {items.map((f, i) => {
          const Icon = featureIcon(f.icon)
          return (
            <Grid key={i} size={{ xs: 12, sm: 6, md: cols }}>
              <Reveal delay={i * 70} sx={{ height: '100%' }}>
                <Box
                  sx={{
                    position: 'relative',
                    height: '100%',
                    p: { xs: 3, md: 3.5 },
                    borderRadius: `${theme.fc.radius.xl}px`,
                    border: `1px solid ${theme.fc.border}`,
                    bgcolor: 'background.paper',
                    overflow: 'hidden',
                    transition: `transform .35s ${theme.fc.ease}, border-color .35s`,
                    '&:hover': { transform: 'translateY(-4px)', borderColor: alpha(theme.fc.brand.primary, 0.45) },
                    '&:hover .fc-ico': { background: theme.fc.gradients.primary, color: theme.fc.brand.primaryContrast },
                  }}
                >
                  <Typography aria-hidden sx={{ position: 'absolute', top: 12, insetInlineEnd: 18, fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: '3.5rem', lineHeight: 1, color: alpha(theme.palette.text.primary, 0.06) }}>
                    {String(i + 1).padStart(2, '0')}
                  </Typography>
                  <Box className="fc-ico" sx={{ width: 52, height: 52, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.primary, 0.14), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main', mb: 3, transition: 'all .3s' }}>
                    <Icon />
                  </Box>
                  <Typography variant="h6" component="h3" sx={{ fontWeight: 700 }}>
                    {f.title}
                  </Typography>
                  {f.text && (
                    <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.65 }}>
                      {f.text}
                    </Typography>
                  )}
                </Box>
              </Reveal>
            </Grid>
          )
        })}
      </Grid>
    </SectionShell>
  )
}

/** Parses "1,200" / "50k" / "4.9" → { target, decimals, grouped, rest }. */
function parseStat(value) {
  const m = String(value ?? '').match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/)
  if (!m) return null
  const num = m[2]
  return { prefix: m[1], target: parseFloat(num.replace(/,/g, '')), decimals: (num.split('.')[1] || '').length, grouped: num.includes(','), rest: m[3] }
}

function CountUp({ value, suffix }) {
  const reduced = useReducedMotion()
  const ref = useRef(null)
  const parsed = parseStat(value)
  const [current, setCurrent] = useState(reduced || !parsed ? null : 0)
  useEffect(() => {
    if (reduced || !parsed || !ref.current || typeof IntersectionObserver === 'undefined') {
      setCurrent(null)
      return undefined
    }
    let raf
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const dur = 1600
        const step = (now) => {
          const p = Math.min(1, (now - start) / dur)
          const eased = 1 - Math.pow(1 - p, 4)
          setCurrent(parsed.target * eased)
          if (p < 1) raf = requestAnimationFrame(step)
          else setCurrent(null)
        }
        raf = requestAnimationFrame(step)
      },
      { threshold: 0.4 },
    )
    io.observe(ref.current)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced])
  const shown =
    current === null || !parsed
      ? value
      : `${parsed.prefix}${current.toLocaleString('en-US', { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals, useGrouping: parsed.grouped })}${parsed.rest}`
  return (
    <span ref={ref} dir="ltr">
      {/* Screen readers get the final value immediately. */}
      <Box component="span" aria-hidden>
        {shown}
        {suffix}
      </Box>
      <Box component="span" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {value}
        {suffix}
      </Box>
    </span>
  )
}

export function StatsSection({ data, tone }) {
  const theme = useTheme()
  const items = data.items || []
  if (!items.length) return null
  const dark = tone === 'dark'
  const body = (
    <Box component="section" sx={{ position: 'relative', bgcolor: dark ? INK : 'transparent', color: dark ? '#fff' : 'inherit', py: { xs: 7, md: 10 }, borderBottom: dark ? `1px solid ${alpha('#fff', 0.06)}` : 'none' }}>
      <Container maxWidth="lg">
        {data.heading && <SectionHeading heading={data.heading} align="center" />}
        <Grid container spacing={{ xs: 4, md: 2 }}>
          {items.map((s, i) => (
            <Grid key={i} size={{ xs: 6, md: 12 / Math.min(items.length, 4) }}>
              <Reveal delay={i * 90} sx={{ textAlign: 'center', position: 'relative', '&::after': { md: i < Math.min(items.length, 4) - 1 ? { content: '""', position: 'absolute', insetInlineEnd: -8, top: '15%', bottom: '15%', width: '1px', bgcolor: dark ? alpha('#fff', 0.1) : theme.fc.border } : {} } }}>
                <Typography
                  component="p"
                  sx={{
                    position: 'relative',
                    fontFamily: theme.fc.displayFont,
                    fontWeight: 800,
                    fontSize: { xs: '3rem', md: '4.75rem' },
                    lineHeight: 0.95,
                    fontVariantNumeric: 'tabular-nums',
                    background: theme.fc.gradients.primary,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  <CountUp value={s.value} suffix={s.suffix || ''} />
                </Typography>
                <Typography variant="eyebrow" component="p" sx={{ mt: 1.25, color: dark ? alpha('#fff', 0.65) : 'text.secondary' }}>
                  {s.label}
                </Typography>
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  )
  return dark ? <DarkZone>{body}</DarkZone> : body
}

export function GallerySection({ data, tone }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const items = (data.items || []).filter((i) => i.media_url)
  const [index, setIndex] = useState(-1)
  const open = index >= 0
  const go = useCallback((d) => setIndex((i) => (i + d + items.length) % items.length), [items.length])
  useEffect(() => {
    if (!open) return undefined
    const rtl = theme.direction === 'rtl'
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1)
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, go, theme.direction])
  if (!items.length) return null
  const current = items[index]
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} />
      <Box sx={{ columnCount: { xs: 1, sm: 2, md: 3 }, columnGap: 2 }}>
        {items.map((it, i) => (
          <Reveal key={i} delay={(i % 3) * 80} sx={{ breakInside: 'avoid', mb: 2 }}>
            <ButtonBase
              onClick={() => setIndex(i)}
              aria-label={it.alt || t('site.gallery.open', { n: i + 1 })}
              sx={{ display: 'block', width: '100%', borderRadius: `${theme.fc.radius.lg}px`, overflow: 'hidden', position: 'relative', '&:hover img': { transform: 'scale(1.05)' }, '&:hover .fc-cap': { opacity: 1 } }}
            >
              <Box component="img" src={it.media_thumbnail_url || it.media_url} alt={it.alt || ''} loading="lazy" sx={{ display: 'block', width: '100%', height: 'auto', transition: `transform .8s ${theme.fc.ease}` }} />
              {it.caption && (
                <Box className="fc-cap" sx={{ position: 'absolute', insetInline: 0, bottom: 0, p: 2, color: '#fff', textAlign: 'start', background: `linear-gradient(180deg, transparent, ${alpha(INK, 0.85)})`, opacity: 0, transition: 'opacity .3s', fontSize: '0.875rem' }}>
                  {it.caption}
                </Box>
              )}
            </ButtonBase>
          </Reveal>
        ))}
      </Box>
      <Dialog open={open} onClose={() => setIndex(-1)} fullScreen PaperProps={{ sx: { bgcolor: alpha(INK, 0.97), backgroundImage: 'none', border: 'none', borderRadius: 0 } }} aria-label={current?.alt || t('site.gallery.counter', { n: index + 1, total: items.length })}>
        {current && (
          <Box sx={{ position: 'relative', height: '100%', display: 'grid', placeItems: 'center', p: { xs: 2, md: 8 }, color: '#fff' }}>
            <Box component="img" src={current.media_url} alt={current.alt || ''} sx={{ maxWidth: '100%', maxHeight: '82vh', objectFit: 'contain', borderRadius: 2 }} />
            <Box sx={{ position: 'absolute', bottom: 20, insetInline: 0, textAlign: 'center' }}>
              {current.caption && <Typography sx={{ mb: 0.5 }}>{current.caption}</Typography>}
              <Typography variant="caption" sx={{ color: alpha('#fff', 0.6) }}>
                {t('site.gallery.counter', { n: index + 1, total: items.length })}
              </Typography>
            </Box>
            <IconButton onClick={() => setIndex(-1)} aria-label={t('site.gallery.close')} sx={{ position: 'absolute', top: 16, insetInlineEnd: 16, color: '#fff', bgcolor: alpha('#fff', 0.08) }}>
              <CloseRoundedIcon />
            </IconButton>
            {items.length > 1 && (
              <>
                <IconButton onClick={() => go(-1)} aria-label={t('site.gallery.prev')} sx={{ position: 'absolute', insetInlineStart: 16, top: '50%', color: '#fff', bgcolor: alpha('#fff', 0.08) }}>
                  <ChevronLeftRoundedIcon sx={flipInRtl} />
                </IconButton>
                <IconButton onClick={() => go(1)} aria-label={t('site.gallery.next')} sx={{ position: 'absolute', insetInlineEnd: 16, top: '50%', color: '#fff', bgcolor: alpha('#fff', 0.08) }}>
                  <ChevronRightRoundedIcon sx={flipInRtl} />
                </IconButton>
              </>
            )}
          </Box>
        )}
      </Dialog>
    </SectionShell>
  )
}

