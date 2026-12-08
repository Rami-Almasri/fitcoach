import { useEffect, useRef, useState } from 'react'
import { Avatar, Box, Button, ButtonBase, Grid2 as Grid, IconButton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import FormatQuoteRoundedIcon from '@mui/icons-material/FormatQuoteRounded'
import { flipInRtl } from '../../../components/rtl'
import FaqAccordion from '../components/FaqAccordion'
import { ContactForm, ContactInfo } from '../components/Contact'
import { Eyebrow, Reveal, SectionHeading, SectionShell, Stars } from '../lib/ui'

export function TestimonialsSection({ data, tone }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const items = data.items || []
  const track = useRef(null)
  const [active, setActive] = useState(0)
  const rtl = theme.direction === 'rtl'

  useEffect(() => {
    const el = track.current
    if (!el) return undefined
    const onScroll = () => {
      const first = el.firstElementChild
      if (!first) return
      const w = first.getBoundingClientRect().width + 20
      setActive(Math.min(items.length - 1, Math.round(Math.abs(el.scrollLeft) / w)))
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [items.length])

  if (!items.length) return null
  const scrollTo = (i) => {
    const el = track.current
    const card = el?.children[i]
    if (!card) return
    const w = card.getBoundingClientRect().width + 20
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: (rtl ? -1 : 1) * w * i, behavior: smooth ? 'smooth' : 'auto' })
  }
  const go = (d) => scrollTo(Math.max(0, Math.min(items.length - 1, active + d)))

  return (
    <SectionShell tone={tone}>
      <SectionHeading
        heading={data.heading}
        action={
          items.length > 1 && (
            <Stack direction="row" spacing={1}>
              <IconButton onClick={() => go(-1)} disabled={active === 0} aria-label={t('site.testimonials.prev')} sx={{ border: `1px solid ${theme.fc.borderStrong}`, width: 48, height: 48 }}>
                <ArrowBackRoundedIcon sx={flipInRtl} />
              </IconButton>
              <IconButton onClick={() => go(1)} disabled={active >= items.length - 1} aria-label={t('site.testimonials.next')} sx={{ border: `1px solid ${theme.fc.borderStrong}`, width: 48, height: 48 }}>
                <ArrowForwardRoundedIcon sx={flipInRtl} />
              </IconButton>
            </Stack>
          )
        }
      />
      <Box
        ref={track}
        role="region"
        aria-roledescription="carousel"
        aria-label={data.heading || undefined}
        tabIndex={0}
        sx={{
          display: 'flex',
          gap: '20px',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          pb: 1,
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          scrollPaddingInline: { xs: 16, sm: 0 },
          '&:focus-visible': { outline: 'none', boxShadow: theme.fc.focusRing, borderRadius: 2 },
        }}
      >
        {items.map((q, i) => (
          <Box
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${items.length}`}
            component="figure"
            sx={{
              m: 0,
              flex: { xs: '0 0 86%', sm: '0 0 calc(50% - 10px)', md: '0 0 calc(33.333% - 14px)' },
              scrollSnapAlign: 'start',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              p: { xs: 3, md: 4 },
              borderRadius: '28px',
              border: `1px solid ${theme.fc.border}`,
              bgcolor: 'background.paper',
              minHeight: 280,
            }}
          >
            <FormatQuoteRoundedIcon aria-hidden sx={{ fontSize: 56, color: theme.fc.brand.primary, opacity: 0.9, transform: rtl ? 'scaleX(-1)' : 'none', mb: 1 }} />
            {q.rating ? <Stars value={q.rating} sx={{ mb: 2 }} /> : null}
            <Typography component="blockquote" sx={{ m: 0, fontSize: { xs: '1.0625rem', md: '1.1875rem' }, lineHeight: 1.6, fontWeight: 500, flex: 1 }}>
              {q.quote}
            </Typography>
            <Stack component="figcaption" direction="row" spacing={1.5} alignItems="center" sx={{ mt: 3 }}>
              <Avatar src={q.avatar_media_url || undefined} alt="" sx={{ width: 44, height: 44, background: theme.fc.gradients.secondary, color: '#fff', fontWeight: 700 }}>
                {q.name?.[0]}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 700 }}>{q.name}</Typography>
                {q.role && (
                  <Typography variant="body2" color="text.secondary">
                    {q.role}
                  </Typography>
                )}
              </Box>
            </Stack>
          </Box>
        ))}
      </Box>
      {items.length > 1 && (
        <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 3 }}>
          {items.map((_, i) => (
            <ButtonBase
              key={i}
              onClick={() => scrollTo(i)}
              aria-label={t('site.testimonials.goTo', { n: i + 1 })}
              aria-current={i === active ? 'true' : undefined}
              sx={{ width: i === active ? 28 : 8, height: 8, borderRadius: 4, bgcolor: i === active ? theme.fc.brand.primary : alpha(theme.palette.text.primary, 0.2), transition: 'all .3s' }}
            />
          ))}
        </Stack>
      )}
    </SectionShell>
  )
}

export function FaqSection({ data, tone }) {
  const { t } = useTranslation()
  const faqs = data.faqs || []
  if (!faqs.length) return null
  return (
    <SectionShell tone={tone}>
      <Grid container spacing={{ xs: 4, md: 8 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 110 } }}>
            <Eyebrow>{t('site.faq.eyebrow')}</Eyebrow>
            <Typography variant="display2" component="h2" sx={{ mt: 1.5 }}>
              {data.heading || t('site.faq.title')}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 380 }}>
              {t('site.faq.stillText')}
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ mt: 3 }} flexWrap="wrap" useFlexGap>
              <Button variant="outlined" color="inherit" component={RouterLink} to="/faq" endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
                {t('site.viewAll')}
              </Button>
              <Button color="inherit" component={RouterLink} to="/contact">
                {t('site.faq.contact')}
              </Button>
            </Stack>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Reveal>
            <FaqAccordion items={faqs} defaultOpen={faqs[0]?.id} />
          </Reveal>
        </Grid>
      </Grid>
    </SectionShell>
  )
}

export function ContactSection({ data, tone }) {
  const theme = useTheme()
  const contact = data.contact || {}
  const showForm = data.show_form !== false
  return (
    <SectionShell tone={tone}>
      <Grid container spacing={{ xs: 5, md: 8 }}>
        <Grid size={{ xs: 12, md: showForm ? 5 : 12 }}>
          <SectionHeading heading={data.heading} subheading={data.text} sx={{ mb: 4 }} />
          <ContactInfo contact={contact} showHours={data.show_hours !== false} showSocial={data.show_social !== false} />
        </Grid>
        {showForm && (
          <Grid size={{ xs: 12, md: 7 }}>
            <Reveal>
              <Box sx={{ position: 'relative', p: { xs: 2.5, sm: 4, md: 5 }, borderRadius: '28px', border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper', boxShadow: theme.palette.mode === 'dark' ? 'none' : '0 30px 80px -40px rgba(15,20,25,0.25)' }}>
                <ContactForm />
              </Box>
            </Reveal>
          </Grid>
        )}
      </Grid>
    </SectionShell>
  )
}
