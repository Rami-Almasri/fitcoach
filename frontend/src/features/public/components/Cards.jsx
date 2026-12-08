import { Avatar, Box, Chip, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import { formatCurrency, formatDate } from '../../../utils/format'
import { INK, Monogram, Stars } from '../lib/ui'

const cardBase = (theme) => ({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  borderRadius: `${theme.fc.radius.xl}px`,
  overflow: 'hidden',
  textDecoration: 'none',
  color: 'inherit',
  border: `1px solid ${theme.fc.border}`,
  bgcolor: 'background.paper',
  transition: `transform .35s ${theme.fc.ease}, border-color .35s, box-shadow .35s`,
  '&:hover': { transform: 'translateY(-4px)', borderColor: alpha(theme.fc.brand.primary, 0.4), boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.18) },
  '&:hover .fc-zoom': { transform: 'scale(1.06)' },
  '&:focus-visible': { outline: 'none', boxShadow: theme.fc.focusRing },
})

/** Portrait coach card linking to `/coaches/:slug`. */
export function CoachCard({ coach }) {
  const theme = useTheme()
  const { t } = useTranslation()
  return (
    <Box component={RouterLink} to={`/coaches/${coach.slug}`} sx={{ ...cardBase(theme), bgcolor: INK, color: '#fff', border: 'none' }} aria-label={coach.name}>
      <Box sx={{ position: 'relative', aspectRatio: '4 / 5', overflow: 'hidden' }}>
        {coach.photo_url ? (
          <Box className="fc-zoom" component="img" src={coach.photo_url} alt="" loading="lazy" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: `transform .8s ${theme.fc.ease}` }} />
        ) : (
          <Monogram name={coach.name} sx={{ transition: `transform .8s ${theme.fc.ease}` }} />
        )}
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, transparent 35%, ${alpha(INK, 0.6)} 65%, ${INK} 100%)` }} />
        {coach.accepts_new_clients && (
          <Chip
            size="small"
            label={t('site.coaches.accepting')}
            sx={{ position: 'absolute', top: 14, insetInlineStart: 14, bgcolor: alpha(INK, 0.6), color: '#fff', backdropFilter: 'blur(8px)', fontWeight: 600, '&::before': { content: '""', width: 6, height: 6, borderRadius: '50%', bgcolor: theme.fc.brand.primary, marginInlineStart: 1.25 } }}
          />
        )}
        <Box sx={{ position: 'absolute', insetInline: 0, bottom: 0, p: 2.5 }}>
          <Typography variant="display3" component="h3" sx={{ fontSize: { xs: '1.75rem', md: '2rem' } }}>
            {coach.name}
          </Typography>
          {(coach.headline || coach.specialization) && <Typography sx={{ mt: 0.5, color: alpha('#fff', 0.75), fontSize: '0.9375rem' }}>{coach.headline || coach.specialization}</Typography>}
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1.5 }}>
            {coach.years_experience ? (
              <Typography variant="eyebrow" sx={{ color: theme.fc.brand.primary }}>
                {t('site.coaches.years', { count: coach.years_experience })}
              </Typography>
            ) : (
              <span />
            )}
            <Box sx={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: theme.fc.brand.primary, color: theme.fc.brand.primaryContrast }}>
              <ArrowOutwardRoundedIcon fontSize="small" sx={{ '[dir="rtl"] &': { transform: 'scaleX(-1)' } }} />
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
  )
}

/** Price label for a listing/plan (`Free` when zero). */
export function usePriceLabel() {
  const { t, i18n } = useTranslation()
  return (price, currency, isFree) => (isFree || Number(price) <= 0 ? t('site.programs.free') : formatCurrency(Number(price), currency, { locale: i18n.language, minimumFractionDigits: 0, maximumFractionDigits: Number(price) % 1 ? 2 : 0 }))
}

/** Marketplace program card linking to `/programs/:slug`. */
export function ProgramCard({ program }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const price = usePriceLabel()
  return (
    <Box component={RouterLink} to={`/programs/${program.slug}`} sx={cardBase(theme)}>
      <Box sx={{ position: 'relative', aspectRatio: '16 / 10', overflow: 'hidden', bgcolor: INK }}>
        {program.cover_url ? (
          <Box className="fc-zoom" component="img" src={program.cover_url} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: `transform .8s ${theme.fc.ease}` }} />
        ) : (
          <Monogram name={program.title} sx={{ fontSize: '2.5rem' }} />
        )}
        <Chip
          label={price(program.price, program.currency, program.is_free)}
          sx={{ position: 'absolute', top: 12, insetInlineEnd: 12, '&&': { fontWeight: 800, bgcolor: program.is_free ? theme.fc.brand.primary : alpha(INK, 0.72), color: program.is_free ? theme.fc.brand.primaryContrast : '#fff' }, backdropFilter: 'blur(8px)' }}
        />
      </Box>
      <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.25 }}>
          {program.difficulty && <Chip size="small" variant="outlined" label={t(`site.programs.levels.${program.difficulty}`, { defaultValue: program.difficulty })} />}
          {program.duration_weeks ? <Chip size="small" variant="outlined" label={t('site.programs.weeks', { count: program.duration_weeks })} /> : null}
        </Stack>
        <Typography variant="h6" component="h3" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
          {program.title}
        </Typography>
        {program.summary && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {program.summary}
          </Typography>
        )}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 'auto', pt: 2 }}>
          {program.coach ? (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
              <Avatar src={program.coach.photo_url || undefined} alt="" sx={{ width: 28, height: 28, fontSize: '0.75rem' }}>
                {program.coach.name?.[0]}
              </Avatar>
              <Typography variant="body2" noWrap>
                {program.coach.name}
              </Typography>
            </Stack>
          ) : (
            <span />
          )}
          {program.rating_count > 0 && (
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Stars value={program.rating_avg} />
              <Typography variant="caption" color="text.secondary">
                ({program.rating_count})
              </Typography>
            </Stack>
          )}
        </Stack>
      </Box>
    </Box>
  )
}

/** Blog post card. `featured` renders the large horizontal variant. */
export function PostCard({ post, featured = false }) {
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const date = post.published_at ? formatDate(post.published_at, { locale: i18n.language, dateStyle: 'medium' }) : null
  return (
    <Box component={RouterLink} to={`/blog/${post.slug}`} sx={{ ...cardBase(theme), flexDirection: featured ? { xs: 'column', md: 'row' } : 'column' }}>
      <Box sx={{ position: 'relative', overflow: 'hidden', bgcolor: INK, aspectRatio: featured ? { xs: '16 / 9', md: 'auto' } : '16 / 9', flex: featured ? { md: '0 0 56%' } : 'none', minHeight: featured ? { md: 380 } : 0 }}>
        {post.cover_url ? (
          <Box className="fc-zoom" component="img" src={post.cover_url} alt="" loading="lazy" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: `transform .8s ${theme.fc.ease}` }} />
        ) : (
          <Monogram name={post.category?.name || post.title} sx={{ fontSize: featured ? '5rem' : '3rem' }} />
        )}
        {featured && <Chip label={t('site.blog.featured')} sx={{ position: 'absolute', top: 16, insetInlineStart: 16, '&&': { fontWeight: 700, bgcolor: theme.fc.brand.primary, color: theme.fc.brand.primaryContrast } }} />}
      </Box>
      <Box sx={{ p: featured ? { xs: 3, md: 5 } : 2.5, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: featured ? 'center' : 'flex-start' }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5, color: 'text.secondary' }}>
          {post.category && (
            <Typography variant="eyebrow" sx={{ color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
              {post.category.name}
            </Typography>
          )}
          {post.reading_minutes ? (
            <Typography variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
              <ScheduleRoundedIcon sx={{ fontSize: 14 }} /> {t('site.blog.minRead', { count: post.reading_minutes })}
            </Typography>
          ) : null}
        </Stack>
        <Typography variant={featured ? 'display2' : 'h6'} component="h3" sx={{ fontWeight: featured ? undefined : 700, lineHeight: featured ? 1 : 1.3, textTransform: featured ? 'uppercase' : 'none' }}>
          {post.title}
        </Typography>
        {post.excerpt && (
          <Typography color="text.secondary" sx={{ mt: 1.25, fontSize: featured ? '1.0625rem' : '0.9375rem', display: '-webkit-box', WebkitLineClamp: featured ? 4 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {post.excerpt}
          </Typography>
        )}
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 'auto', pt: 2.5 }}>
          {post.author && (
            <>
              <Avatar src={post.author.avatar_url || undefined} alt="" sx={{ width: 28, height: 28, fontSize: '0.75rem' }}>
                {post.author.name?.[0]}
              </Avatar>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {post.author.name}
              </Typography>
            </>
          )}
          {date && (
            <Typography variant="body2" color="text.secondary" sx={{ marginInlineStart: post.author ? 1 : 0 }}>
              {post.author ? '· ' : ''}
              {date}
            </Typography>
          )}
        </Stack>
      </Box>
    </Box>
  )
}
