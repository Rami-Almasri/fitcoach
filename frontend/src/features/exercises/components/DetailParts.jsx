import { useState } from 'react'
import { Box, Card, CardActionArea, Chip, LinearProgress, Stack, Typography, alpha, useTheme } from '@mui/material'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import HealthAndSafetyRoundedIcon from '@mui/icons-material/HealthAndSafetyRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import PlayCircleRoundedIcon from '@mui/icons-material/PlayCircleRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { flipInRtl } from '../../../components/rtl'
import ExerciseThumb from './ExerciseThumb'
import { DifficultyMeter, MuscleDot, parseSteps } from './meta'

/** Numbered step list from newline separated text. */
export function StepList({ text, emptyText }) {
  const theme = useTheme()
  const steps = parseSteps(text)
  if (!steps.length)
    return (
      <Typography variant="body2" color="text.secondary">
        {emptyText}
      </Typography>
    )
  return (
    <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.25 }}>
      {steps.map((s, i) => (
        <Box component="li" key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', animation: `fcFadeUp .3s ${i * 40}ms both` }}>
          <Box
            aria-hidden
            sx={{
              width: 28,
              height: 28,
              flexShrink: 0,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              fontFamily: theme.fc.displayFont,
              fontWeight: 800,
              fontSize: '0.95rem',
              color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main',
              bgcolor: alpha(theme.fc.brand.primary, 0.12),
              border: `1px solid ${alpha(theme.fc.brand.primary, 0.3)}`,
            }}
          >
            {i + 1}
          </Box>
          <Typography variant="body1" sx={{ pt: 0.25 }}>
            {s}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}

/** Warning / safety callout with bullet list. */
export function Callout({ tone = 'warning', title, text }) {
  const theme = useTheme()
  const steps = parseSteps(text)
  if (!steps.length) return null
  const c = theme.palette[tone].main
  const Icon = tone === 'warning' ? WarningAmberRoundedIcon : HealthAndSafetyRoundedIcon
  return (
    <Box sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 4, bgcolor: alpha(c, 0.07), border: `1px solid ${alpha(c, 0.25)}`, position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', insetInlineStart: 0, top: 0, bottom: 0, width: 3, bgcolor: c }} />
      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: c, mb: 1.25 }}>
        <Icon fontSize="small" />
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
      </Stack>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 0.75 }}>
        {steps.map((s, i) => (
          <Box component="li" key={i} sx={{ display: 'flex', gap: 1.25 }}>
            <Box sx={{ mt: '9px', width: 5, height: 5, borderRadius: '50%', bgcolor: c, flexShrink: 0 }} />
            <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
              {s}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

/** Muscles with activation bars. */
export function MuscleActivationList({ title, muscles = [], strong = false }) {
  const theme = useTheme()
  if (!muscles.length) return null
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">
        {title}
      </Typography>
      <Stack spacing={1.25} sx={{ mt: 0.75 }}>
        {muscles.map((m) => (
          <Box key={m.id}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <MuscleDot color={m.color} />
              <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
                {m.name}
              </Typography>
              {m.activation !== null && m.activation !== undefined && (
                <Typography variant="caption" className="fc-num" sx={{ fontFamily: theme.fc.displayFont, fontWeight: 700, fontSize: '0.9rem' }}>
                  {m.activation}%
                </Typography>
              )}
            </Stack>
            {m.activation !== null && m.activation !== undefined && (
              <LinearProgress
                variant="determinate"
                value={m.activation}
                sx={{ height: 6, '& .MuiLinearProgress-bar': { bgcolor: strong ? theme.fc.brand.primary : alpha(theme.fc.brand.primary, 0.45) } }}
              />
            )}
          </Box>
        ))}
      </Stack>
    </Box>
  )
}

function LadderStep({ item, to, current = false, label }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const content = (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: 1.25, minWidth: 0 }}>
      <ExerciseThumb exercise={item} aspect="1 / 1" iconSize={16} radius={10} sx={{ width: 48, flexShrink: 0 }} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {label && (
          <Typography variant="eyebrow" sx={{ color: current ? (theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main') : 'text.secondary', fontSize: '0.625rem' }}>
            {label}
          </Typography>
        )}
        <Typography variant="body2" sx={{ fontWeight: 650, lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {item.name}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }} useFlexGap flexWrap="wrap">
          <DifficultyMeter value={item.difficulty} showLabel={false} />
          {item.reason && <Chip size="small" label={t(`exercises.reason.${item.reason}`, { defaultValue: item.reason })} sx={{ height: 20, fontSize: '0.65rem' }} />}
        </Stack>
      </Box>
    </Stack>
  )
  return (
    <Card
      sx={{
        minWidth: 0,
        flex: 1,
        ...(current && { borderColor: alpha(theme.fc.brand.primary, 0.5), boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.25), bgcolor: alpha(theme.fc.brand.primary, 0.05) }),
      }}
    >
      {to && !current ? (
        <CardActionArea component={RouterLink} to={to} title={item.notes || undefined}>
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  )
}

/**
 * Progression ladder: regressions (easier) → current → progressions (harder), plus alternatives.
 * @param {{ exercise: object, linkFor: (item) => string }} props
 */
export function ProgressionLadder({ exercise, linkFor }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const regressions = [...(exercise.regressions || [])].sort((a, b) => b.sort_order - a.sort_order)
  const progressions = [...(exercise.progressions || [])].sort((a, b) => a.sort_order - b.sort_order)
  const steps = [
    ...regressions.map((r) => ({ item: r, label: t('exercises.detail.easier') })),
    { item: exercise, current: true, label: t('exercises.detail.current') },
    ...progressions.map((p) => ({ item: p, label: t('exercises.detail.harder') })),
  ]
  if (steps.length === 1) return null
  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1, md: 0 }} alignItems="stretch" sx={{ position: 'relative' }}>
        {steps.map((s, i) => (
          <Stack key={`${s.item.id}-${i}`} direction={{ xs: 'column', md: 'row' }} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ width: '100%', transform: { md: `translateY(${(steps.length - 1 - i) * 6}px)` } }}>
              <LadderStep item={s.item} current={s.current} label={s.label} to={s.current ? null : linkFor(s.item)} />
            </Box>
            {i < steps.length - 1 && (
              <Box aria-hidden sx={{ display: 'grid', placeItems: 'center', color: alpha(theme.palette.text.primary, 0.3), px: { md: 0.5 }, py: { xs: 0.25, md: 0 } }}>
                <ArrowForwardRoundedIcon sx={{ fontSize: 18, transform: { xs: 'rotate(90deg)', md: 'none' }, ...flipInRtl }} />
              </Box>
            )}
          </Stack>
        ))}
      </Stack>
    </Box>
  )
}

export function AlternativesRow({ items = [], linkFor }) {
  if (!items.length) return null
  return (
    <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' } }}>
      {[...items]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((a) => (
          <LadderStep key={a.id} item={a} to={linkFor(a)} />
        ))}
    </Box>
  )
}

/** Media hero: video embed / uploaded video / image gallery, or a generated placeholder. */
export function MediaHero({ exercise }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const items = []
  if (exercise.video_embed_url) items.push({ key: 'video', kind: 'embed', src: exercise.video_embed_url })
  ;(exercise.media || [])
    .filter((m) => m.status === undefined || m.status === 'active')
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .forEach((m) => {
      if (m.embed_url) items.push({ key: `m${m.id}`, kind: 'embed', src: m.embed_url, caption: m.caption })
      else if (m.type === 'video' || (m.mime_type || '').startsWith('video/')) items.push({ key: `m${m.id}`, kind: 'video', src: m.url, poster: m.thumbnail_url, caption: m.caption })
      else if (m.url) items.push({ key: `m${m.id}`, kind: 'image', src: m.url, thumb: m.thumbnail_url || m.url, caption: m.caption })
    })
  if (!items.length && exercise.thumbnail_url) items.push({ key: 'thumb', kind: 'image', src: exercise.thumbnail_url, thumb: exercise.thumbnail_url })
  const [active, setActive] = useState(0)
  const cur = items[Math.min(active, items.length - 1)]

  return (
    <Box>
      <Box sx={{ position: 'relative', aspectRatio: '16 / 10', borderRadius: 4, overflow: 'hidden', bgcolor: '#000', border: `1px solid ${theme.fc.border}` }}>
        {!cur ? (
          <ExerciseThumb exercise={exercise} aspect="16 / 10" iconSize={56} sx={{ height: '100%' }} />
        ) : cur.kind === 'embed' ? (
          <Box component="iframe" key={cur.key} src={cur.src} title={exercise.name} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen sx={{ border: 0, width: '100%', height: '100%', display: 'block' }} />
        ) : cur.kind === 'video' ? (
          <Box component="video" key={cur.key} src={cur.src} poster={cur.poster || undefined} controls playsInline sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
        ) : (
          <Box component="img" key={cur.key} src={cur.src} alt={cur.caption || exercise.name} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', animation: 'fcFadeUp .3s both' }} />
        )}
        {!cur && (
          <Chip label={t('exercises.detail.noMedia')} size="small" sx={{ position: 'absolute', bottom: 12, insetInlineStart: 12, bgcolor: alpha('#0A0C0F', 0.6), color: '#fff', backdropFilter: 'blur(8px)' }} />
        )}
      </Box>
      {cur?.caption && (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.75 }}>
          {cur.caption}
        </Typography>
      )}
      {items.length > 1 && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.25, overflowX: 'auto', pb: 0.5 }}>
          {items.map((it, i) => (
            <Box
              key={it.key}
              component="button"
              type="button"
              onClick={() => setActive(i)}
              aria-label={it.caption || `${i + 1}`}
              aria-pressed={i === active}
              sx={{
                p: 0,
                flexShrink: 0,
                width: 84,
                aspectRatio: '16 / 10',
                borderRadius: 2,
                overflow: 'hidden',
                cursor: 'pointer',
                border: `2px solid ${i === active ? theme.fc.brand.primary : 'transparent'}`,
                bgcolor: theme.fc.surface.sunken,
                display: 'grid',
                placeItems: 'center',
                color: 'text.secondary',
                transition: 'border-color .15s',
                '&:focus-visible': { boxShadow: theme.fc.focusRing, outline: 'none' },
              }}
            >
              {it.kind === 'image' ? <Box component="img" src={it.thumb} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : it.poster ? <Box component="img" src={it.poster} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <PlayCircleRoundedIcon />}
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  )
}
