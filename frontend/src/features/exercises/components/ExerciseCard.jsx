import { Box, Card, CardActionArea, Chip, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { flipInRtl } from '../../../components/rtl'
import ExerciseThumb from './ExerciseThumb'
import { DifficultyMeter, MuscleDot, TrackingIcon } from './meta'

function EquipmentChips({ items = [], max = 2 }) {
  const { t } = useTranslation()
  if (!items.length) return null
  const shown = items.slice(0, max)
  return (
    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
      {shown.map((e) => (
        <Chip key={e.id} size="small" variant="outlined" label={e.name} sx={{ fontWeight: 500, opacity: e.is_optional ? 0.7 : 1 }} />
      ))}
      {items.length > max && <Chip size="small" label={t('exercises.more', { count: items.length - max })} sx={{ fontWeight: 600 }} />}
    </Stack>
  )
}

function MuscleLine({ exercise }) {
  const muscles = exercise.primary_muscles || []
  if (!muscles.length) return null
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
      <MuscleDot color={muscles[0].color} size={7} />
      <Typography variant="caption" color="text.secondary" noWrap sx={{ fontWeight: 500 }}>
        {muscles.map((m) => m.name).join(' · ')}
      </Typography>
    </Stack>
  )
}

/**
 * Rich exercise card (grid). `to` makes it a link.
 * @param {{ exercise: object, to?: string, onClick?: () => void, footer?: React.ReactNode, badge?: React.ReactNode }} props
 */
export default function ExerciseCard({ exercise, to, onClick, footer, badge, sx }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const linkProps = to ? { component: RouterLink, to } : { onClick }
  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': { transform: 'translateY(-3px)', borderColor: theme.fc.borderStrong, boxShadow: theme.palette.mode === 'dark' ? '0 18px 40px -20px rgba(0,0,0,.9)' : '0 18px 40px -20px rgba(15,20,25,.25)' },
        '&:hover .fc-thumb img, &:hover .fc-thumb > div': { transform: 'scale(1.04)' },
        ...sx,
      }}
    >
      <CardActionArea {...linkProps} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }} aria-label={exercise.name}>
        <Box className="fc-thumb" sx={{ position: 'relative', overflow: 'hidden', '& img, & > div > div': { transition: `transform .5s ${theme.fc.ease}` } }}>
          <ExerciseThumb exercise={exercise} />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)', pointerEvents: 'none' }} />
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ position: 'absolute', insetInline: 10, bottom: 10 }}>
            <Box sx={{ px: 1, py: 0.625, borderRadius: 999, bgcolor: alpha('#0A0C0F', 0.55), backdropFilter: 'blur(8px)' }}>
              <DifficultyMeter value={exercise.difficulty} onDark />
            </Box>
            <Box sx={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', bgcolor: alpha('#0A0C0F', 0.55), backdropFilter: 'blur(8px)' }} title={t(`exercises.tracking.${exercise.tracking_type}`)}>
              <TrackingIcon type={exercise.tracking_type} sx={{ fontSize: 16 }} />
            </Box>
          </Stack>
          {badge && <Box sx={{ position: 'absolute', top: 10, insetInlineStart: 10 }}>{badge}</Box>}
        </Box>
        <Stack spacing={1} sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" component="h3" sx={{ fontSize: '1rem', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {exercise.name}
          </Typography>
          <MuscleLine exercise={exercise} />
          <Box sx={{ flex: 1 }} />
          <EquipmentChips items={exercise.equipment} />
          {footer}
        </Stack>
      </CardActionArea>
    </Card>
  )
}

/** Dense list row variant. */
export function ExerciseListItem({ exercise, to, onClick, trailing }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const linkProps = to ? { component: RouterLink, to } : { onClick }
  return (
    <Card sx={{ '&:hover': { borderColor: theme.fc.borderStrong } }}>
      <CardActionArea {...linkProps} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.25, justifyContent: 'flex-start' }}>
        <ExerciseThumb exercise={exercise} aspect="1 / 1" iconSize={18} radius={12} sx={{ width: 64, flexShrink: 0 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap sx={{ fontWeight: 650 }}>
            {exercise.name}
          </Typography>
          <MuscleLine exercise={exercise} />
        </Box>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary', minWidth: 130 }}>
            <TrackingIcon type={exercise.tracking_type} sx={{ fontSize: 16 }} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t(`exercises.tracking.${exercise.tracking_type}`)}
            </Typography>
          </Stack>
          <Box sx={{ minWidth: 120 }}>
            <DifficultyMeter value={exercise.difficulty} />
          </Box>
          <Box sx={{ width: 200, display: { xs: 'none', lg: 'block' } }}>
            <EquipmentChips items={exercise.equipment} max={2} />
          </Box>
        </Stack>
        {trailing}
        <ChevronRightRoundedIcon sx={{ color: 'text.disabled', ...flipInRtl }} />
      </CardActionArea>
    </Card>
  )
}

export function ExerciseCardSkeleton({ list = false }) {
  if (list)
    return (
      <Card sx={{ p: 1.25, display: 'flex', gap: 2, alignItems: 'center' }}>
        <Skeleton variant="rounded" width={64} height={64} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="40%" height={20} />
          <Skeleton width="25%" height={14} />
        </Box>
      </Card>
    )
  return (
    <Card sx={{ height: '100%' }}>
      <Skeleton variant="rectangular" sx={{ aspectRatio: '16 / 10', height: 'auto', borderRadius: 0 }} />
      <Box sx={{ p: 2 }}>
        <Skeleton width="80%" height={22} />
        <Skeleton width="50%" height={14} sx={{ mt: 1 }} />
        <Stack direction="row" spacing={0.5} sx={{ mt: 2 }}>
          <Skeleton variant="rounded" width={64} height={22} />
          <Skeleton variant="rounded" width={52} height={22} />
        </Stack>
      </Box>
    </Card>
  )
}
