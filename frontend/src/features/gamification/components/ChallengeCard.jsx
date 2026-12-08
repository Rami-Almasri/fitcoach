import { Box, Chip, Stack, Typography, alpha, useTheme } from '@mui/material'
import TimerRoundedIcon from '@mui/icons-material/TimerRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import LockRoundedIcon from '@mui/icons-material/LockRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import { useTranslation } from 'react-i18next'
import { RingProgress } from '../../../components'
import useFormat from '../../../hooks/useFormat'
import { MetricIcon, countdown } from '../lib/meta'

/** Cover band: uploaded image or a metric-themed gradient. */
export function ChallengeCover({ challenge, height = 120, children, sx }) {
  const theme = useTheme()
  const p = theme.fc.brand.primary
  const s = theme.fc.brand.secondary
  return (
    <Box
      sx={{
        position: 'relative',
        height,
        overflow: 'hidden',
        background: challenge.cover_image_url
          ? `linear-gradient(180deg, ${alpha('#000', 0.05)} 30%, ${alpha('#000', 0.6)} 100%), url("${challenge.cover_image_url}") center / cover no-repeat`
          : `radial-gradient(120% 140% at 100% 0%, ${alpha(p, 0.55)} 0%, transparent 55%), radial-gradient(100% 120% at 0% 100%, ${alpha(s, 0.55)} 0%, transparent 60%), ${theme.fc.surface.raised}`,
        ...sx,
      }}
    >
      {!challenge.cover_image_url && (
        <MetricIcon metric={challenge.metric} aria-hidden sx={{ position: 'absolute', insetInlineEnd: -10, bottom: -18, fontSize: height * 0.95, color: alpha('#fff', 0.14), transform: 'rotate(-12deg)' }} />
      )}
      {children}
    </Box>
  )
}

/** Countdown chip with urgency colour. */
export function CountdownChip({ challenge, size = 'small' }) {
  const { t } = useTranslation()
  const cd = countdown(t, challenge.starts_at, challenge.ends_at)
  return (
    <Chip
      size={size}
      icon={<TimerRoundedIcon />}
      label={cd.label}
      color={cd.state === 'ended' ? 'default' : cd.urgent ? 'warning' : cd.state === 'upcoming' ? 'info' : 'success'}
      variant={cd.state === 'ended' ? 'outlined' : 'filled'}
      sx={{ fontWeight: 700, backdropFilter: 'blur(6px)' }}
    />
  )
}

/** Target as "30 workouts". */
export function useTargetLabel() {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  return (c, value = c.target_value) => `${formatNumber(value)} ${t(`gamification.metricUnits.${c.metric}`, { defaultValue: '' })}`.trim()
}

/**
 * Player challenge card with cover, metric, target, countdown, participants, my progress ring.
 * @param {{ challenge: object, onOpen: () => void, action?: React.ReactNode }} props
 */
export default function ChallengeCard({ challenge: c, onOpen, action }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber } = useFormat()
  const target = useTargetLabel()
  const mine = c.my_participation
  const joined = Boolean(mine?.joined_at)
  const done = Boolean(mine?.completed_at)
  const spots = c.max_participants ? Math.max(0, c.max_participants - (c.participants_count || 0)) : null
  return (
    <Box
      component="article"
      sx={{
        borderRadius: 4,
        overflow: 'hidden',
        border: `1px solid ${done ? alpha(theme.palette.success.main, 0.45) : theme.fc.border}`,
        bgcolor: theme.fc.surface.paper,
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform .2s, box-shadow .2s, border-color .2s',
        '&:hover': { transform: 'translateY(-3px)', borderColor: theme.fc.borderStrong, boxShadow: '0 16px 32px -20px rgba(0,0,0,.6)' },
      }}
    >
      <Box onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())} role="link" tabIndex={0} aria-label={c.name} sx={{ cursor: 'pointer', outline: 'none', '&:focus-visible': { boxShadow: theme.fc.focusRing } }}>
        <ChallengeCover challenge={c} height={128}>
          <Stack direction="row" spacing={0.75} sx={{ position: 'absolute', top: 10, insetInlineStart: 10, insetInlineEnd: 10 }} flexWrap="wrap" useFlexGap>
            <CountdownChip challenge={c} />
            {c.visibility === 'invite' && <Chip size="small" icon={<LockRoundedIcon />} label={t('gamification.challenges.inviteOnly')} sx={{ bgcolor: alpha('#000', 0.45), color: '#fff', '& .MuiChip-icon': { color: '#fff' } }} />}
            {done && <Chip size="small" color="success" icon={<CheckCircleRoundedIcon />} label={t('gamification.challenges.completedBadge')} sx={{ fontWeight: 700 }} />}
          </Stack>
          {joined && (
            <Box sx={{ position: 'absolute', bottom: -34, insetInlineEnd: 14, borderRadius: '50%', bgcolor: theme.fc.surface.paper, p: 0.5, boxShadow: '0 6px 16px -6px rgba(0,0,0,.5)' }}>
              <RingProgress value={mine.percent || 0} size={68} thickness={7} color={done ? theme.palette.success.main : undefined} aria-label={t('gamification.challenges.myProgress')} />
            </Box>
          )}
        </ChallengeCover>
        <Box sx={{ p: 2, pt: 1.75, paddingInlineEnd: joined ? 11 : 2 }}>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'primary.main', mb: 0.5 }}>
            <MetricIcon metric={c.metric} sx={{ fontSize: 16 }} />
            <Typography variant="eyebrow">{t(`gamification.metrics.${c.metric}`, { defaultValue: c.metric })}</Typography>
          </Stack>
          <Typography variant="h5" component="h3" sx={{ lineHeight: 1.25 }}>{c.name}</Typography>
          {c.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {c.description}
            </Typography>
          )}
        </Box>
      </Box>
      <Stack direction="row" spacing={2} sx={{ px: 2, pb: 1.5, color: 'text.secondary' }} flexWrap="wrap" useFlexGap>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {t('gamification.challenges.target')}: {target(c)}
        </Typography>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <GroupsRoundedIcon sx={{ fontSize: 16 }} />
          <Typography variant="caption" className="fc-num">{t('gamification.challenges.participants', { n: formatNumber(c.participants_count ?? 0) })}</Typography>
        </Stack>
        {c.points_reward > 0 && (
          <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'warning.main' }}>
            <StarsRoundedIcon sx={{ fontSize: 16 }} />
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{t('gamification.ptsValue', { value: formatNumber(c.points_reward) })}</Typography>
          </Stack>
        )}
        {spots !== null && (
          <Typography variant="caption" sx={{ fontWeight: 600, color: spots === 0 ? 'error.main' : 'text.secondary' }}>
            {spots === 0 ? t('gamification.challenges.full') : t('gamification.challenges.spotsLeft', { n: formatNumber(spots) })}
          </Typography>
        )}
      </Stack>
      {(joined || action) && (
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mt: 'auto', px: 2, py: 1.25, borderTop: `1px solid ${theme.fc.border}` }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }} className="fc-num">
            {joined ? `${t('gamification.challenges.progressValue', { progress: formatNumber(mine.progress), target: formatNumber(c.target_value) })}${mine.rank ? ` · ${t('gamification.challenges.rank', { rank: mine.rank })}` : ''}` : ''}
          </Typography>
          {action}
        </Stack>
      )}
    </Box>
  )
}
