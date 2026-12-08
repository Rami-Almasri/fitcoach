import { useMemo, useState } from 'react'
import { Avatar, Box, Button, Chip, FormControlLabel, Skeleton, Stack, Switch, ToggleButton, ToggleButtonGroup, Typography, alpha, useTheme } from '@mui/material'
import LeaderboardRoundedIcon from '@mui/icons-material/LeaderboardRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SectionCard } from '../../../components'
import { useToast } from '../../../app/ToastProvider'
import useFormat from '../../../hooks/useFormat'
import { leaderboardsApi, playerGamificationApi } from '../api'
import { BOARD_METRICS, BOARD_PERIODS } from '../lib/meta'

const PODIUM = {
  1: { color: '#F5C542', height: 132 },
  2: { color: '#B8C0CC', height: 100 },
  3: { color: '#CD7F32', height: 80 },
}
const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

function useValue(metric) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  return (v) => `${formatNumber(v)} ${metric?.startsWith('challenge:') ? '' : t(`gamification.boardUnits.${metric}`, { defaultValue: '' })}`.trim()
}

function PodiumSpot({ entry, place, fmt }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const cfg = PODIUM[place]
  if (!entry) return <Box sx={{ flex: 1 }} />
  return (
    <Stack alignItems="center" sx={{ flex: 1, minWidth: 0 }} aria-label={t('gamification.leaderboard.rankN', { n: place })}>
      {place === 1 && <EmojiEventsRoundedIcon sx={{ color: cfg.color, fontSize: 30, mb: 0.5, filter: `drop-shadow(0 2px 6px ${alpha(cfg.color, 0.6)})` }} />}
      <Box sx={{ position: 'relative' }}>
        <Avatar
          src={entry.avatar_url || undefined}
          alt=""
          sx={{
            width: place === 1 ? 76 : 60,
            height: place === 1 ? 76 : 60,
            fontWeight: 800,
            bgcolor: alpha(cfg.color, 0.25),
            color: theme.palette.text.primary,
            border: `3px solid ${cfg.color}`,
            boxShadow: `0 0 0 4px ${alpha(cfg.color, 0.18)}, 0 10px 24px -10px ${alpha(cfg.color, 0.8)}`,
          }}
        >
          {initials(entry.display_name)}
        </Avatar>
        <Box sx={{ position: 'absolute', bottom: -8, insetInline: 0, mx: 'auto', width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: cfg.color, color: '#1a1a1a', fontWeight: 800, fontSize: '0.8rem', border: `2px solid ${theme.fc.surface.paper}` }} className="fc-num">
          {place}
        </Box>
      </Box>
      <Typography variant="body2" sx={{ fontWeight: 700, mt: 1.5, maxWidth: '100%' }} noWrap>
        {entry.display_name}
        {entry.is_me && <Chip label={t('gamification.you')} size="small" color="primary" sx={{ ml: 0.5, height: 18, fontSize: '0.65rem' }} />}
      </Typography>
      <Typography variant="caption" color="text.secondary" className="fc-num" sx={{ fontWeight: 600 }} noWrap>
        {fmt(entry.value)}
      </Typography>
      <Box
        sx={{
          mt: 1,
          width: '100%',
          height: { xs: cfg.height * 0.7, sm: cfg.height },
          borderRadius: '14px 14px 0 0',
          background: `linear-gradient(180deg, ${alpha(cfg.color, 0.45)} 0%, ${alpha(cfg.color, 0.08)} 100%)`,
          border: `1px solid ${alpha(cfg.color, 0.4)}`,
          borderBottom: 'none',
          display: 'grid',
          placeItems: 'center',
          transformOrigin: 'bottom',
          animation: `fcRise .7s cubic-bezier(.2,.8,.2,1) ${place * 0.08}s both`,
          '@keyframes fcRise': { from: { transform: 'scaleY(0)' }, to: { transform: 'scaleY(1)' } },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <Typography variant="stat" sx={{ fontSize: { xs: '1.75rem', sm: '2.5rem' }, color: alpha(theme.palette.text.primary, 0.75) }} className="fc-num">
          {place}
        </Typography>
      </Box>
    </Stack>
  )
}

function RankRow({ entry, fmt, sticky }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const c = theme.fc.brand.primary
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.5}
      alignItems="center"
      aria-current={entry.is_me ? 'true' : undefined}
      sx={{
        px: { xs: 1.5, md: 2 },
        py: 1.25,
        borderRadius: 3,
        border: `1px solid ${entry.is_me ? alpha(c, 0.45) : 'transparent'}`,
        bgcolor: entry.is_me ? alpha(c, 0.1) : 'transparent',
        boxShadow: entry.is_me ? theme.fc.glow(c, 0.2) : 'none',
        ...(sticky && { position: 'sticky', bottom: 8, bgcolor: theme.fc.surface.raised, backdropFilter: 'blur(8px)' }),
        '&:hover': { bgcolor: entry.is_me ? alpha(c, 0.14) : 'action.hover' },
      }}
    >
      <Typography className="fc-num" sx={{ width: 32, textAlign: 'center', fontWeight: 800, color: 'text.secondary', flexShrink: 0 }}>
        {entry.rank}
      </Typography>
      <Avatar src={entry.avatar_url || undefined} alt="" sx={{ width: 36, height: 36, fontSize: '0.85rem', fontWeight: 700 }}>
        {initials(entry.display_name)}
      </Avatar>
      <Typography variant="body2" sx={{ fontWeight: entry.is_me ? 800 : 600, flex: 1, minWidth: 0 }} noWrap>
        {entry.display_name}
      </Typography>
      {entry.is_me && <Chip label={t('gamification.you')} size="small" color="primary" sx={{ height: 22 }} />}
      <Typography variant="body2" className="fc-num" sx={{ fontWeight: 800, flexShrink: 0 }}>
        {fmt(entry.value)}
      </Typography>
    </Stack>
  )
}

function PrivacyToggle({ optedIn, onChange, loading }) {
  const { t } = useTranslation()
  return (
    <FormControlLabel
      control={<Switch checked={Boolean(optedIn)} onChange={(e) => onChange(e.target.checked)} disabled={loading} inputProps={{ 'aria-describedby': 'lb-privacy-help' }} />}
      label={
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('gamification.leaderboard.optIn')}</Typography>
          <Typography id="lb-privacy-help" variant="caption" color="text.secondary">{t('gamification.leaderboard.optInHelp')}</Typography>
        </Box>
      }
      sx={{ m: 0, gap: 1 }}
    />
  )
}

/** Player leaderboard: board selector, podium, ranked list, privacy opt-in. */
export default function LeaderboardPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const toast = useToast()
  const qc = useQueryClient()
  const { formatNumber } = useFormat()
  const [picked, setPicked] = useState(null) // { metric, period }

  const boardsQ = useQuery({ queryKey: ['leaderboards', 'boards'], queryFn: leaderboardsApi.boards })
  const boards = useMemo(() => (Array.isArray(boardsQ.data) ? boardsQ.data : []), [boardsQ.data])
  const fallback = boardsQ.isFetched ? (boards[0] ? { metric: boards[0].metric, period: boards[0].period } : { metric: 'points', period: 'week' }) : null
  const sel = picked || fallback
  const setSel = (next) => setPicked(typeof next === 'function' ? next(sel) : next)

  const q = useQuery({
    queryKey: ['leaderboards', sel?.metric, sel?.period],
    queryFn: () => leaderboardsApi.get({ metric: sel.metric, period: sel.period, limit: 50 }),
    enabled: Boolean(sel),
    placeholderData: keepPreviousData,
  })
  const data = q.data
  const fmt = useValue(sel?.metric)

  const privacy = useMutation({
    mutationFn: (v) => playerGamificationApi.setPrivacy(v),
    onSuccess: (_, v) => {
      toast.success(v ? t('gamification.leaderboard.optedInToast') : t('gamification.leaderboard.optedOutToast'))
      qc.invalidateQueries({ queryKey: ['leaderboards'] })
      qc.invalidateQueries({ queryKey: ['player', 'gamification', 'summary'] })
    },
    onError: (e) => toast.error(e),
  })

  const entries = data?.entries || []
  const top = entries.slice(0, 3)
  const rest = entries.slice(3)
  const meVisible = entries.some((e) => e.is_me)
  const activeBoard = boards.find((b) => b.metric === sel?.metric && b.period === sel?.period)

  return (
    <>
      <PageHeader
        title={t('gamification.leaderboard.title')}
        subtitle={t('gamification.leaderboard.subtitle')}
        actions={data && <PrivacyToggle optedIn={data.viewer_opted_in} onChange={(v) => privacy.mutate(v)} loading={privacy.isPending} />}
      />

      {data && !data.viewer_opted_in && (
        <SectionCard variant="accent" sx={{ mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Box sx={{ width: 48, height: 48, borderRadius: 3, display: 'grid', placeItems: 'center', color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.12), flexShrink: 0 }}>
              <VisibilityOffRoundedIcon />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5">{t('gamification.leaderboard.optedOutTitle')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{t('gamification.leaderboard.optedOutText')}</Typography>
            </Box>
            <Button variant="contained" onClick={() => privacy.mutate(true)} disabled={privacy.isPending}>
              {t('gamification.leaderboard.optInCta')}
            </Button>
          </Stack>
        </SectionCard>
      )}

      <SectionCard sx={{ mb: 3 }} padding={{ xs: 1.5, md: 2 }}>
        <Stack spacing={1.5}>
          {boards.length > 0 && (
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 0.5 }} role="tablist" aria-label={t('gamification.leaderboard.boards')}>
              {boards.map((b) => {
                const on = activeBoard?.id === b.id
                return (
                  <Chip
                    key={b.id}
                    role="tab"
                    aria-selected={on}
                    label={b.name}
                    icon={<LeaderboardRoundedIcon />}
                    color={on ? 'primary' : 'default'}
                    variant={on ? 'filled' : 'outlined'}
                    onClick={() => setSel({ metric: b.metric, period: b.period })}
                    sx={{ fontWeight: 600, flexShrink: 0 }}
                  />
                )
              })}
            </Stack>
          )}
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} justifyContent="space-between">
            <ToggleButtonGroup size="small" exclusive value={sel?.metric || null} onChange={(_, v) => v && setSel((s) => ({ ...s, metric: v }))} aria-label={t('gamification.leaderboard.metric')} sx={{ flexWrap: 'wrap' }}>
              {BOARD_METRICS.map((m) => <ToggleButton key={m} value={m}>{t(`gamification.boardMetrics.${m}`)}</ToggleButton>)}
            </ToggleButtonGroup>
            <ToggleButtonGroup size="small" exclusive value={sel?.period || null} onChange={(_, v) => v && setSel((s) => ({ ...s, period: v }))} aria-label={t('gamification.leaderboard.period')}>
              {BOARD_PERIODS.map((p) => <ToggleButton key={p} value={p}>{t(`gamification.boardPeriods.${p}`)}</ToggleButton>)}
            </ToggleButtonGroup>
          </Stack>
        </Stack>
      </SectionCard>

      {q.isLoading || !sel ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={260} sx={{ borderRadius: 4 }} />
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={56} />)}
        </Stack>
      ) : q.isError ? (
        <SectionCard><ErrorState error={q.error} onRetry={() => q.refetch()} /></SectionCard>
      ) : !entries.length ? (
        <SectionCard><EmptyState icon={<LeaderboardRoundedIcon />} title={t('gamification.leaderboard.empty')} description={t('gamification.leaderboard.emptyText')} /></SectionCard>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0,5fr) minmax(0,7fr)' }, alignItems: 'start', opacity: q.isFetching ? 0.6 : 1, transition: 'opacity .2s' }}>
          <SectionCard variant="hero" padding={{ xs: 2, md: 3 }}>
            <Stack direction="row" spacing={{ xs: 1, sm: 2 }} alignItems="flex-end" sx={{ pt: 1 }}>
              <PodiumSpot entry={top[1]} place={2} fmt={fmt} />
              <PodiumSpot entry={top[0]} place={1} fmt={fmt} />
              <PodiumSpot entry={top[2]} place={3} fmt={fmt} />
            </Stack>
            {data.me && (
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${theme.fc.border}` }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{t('gamification.leaderboard.yourRank')}</Typography>
                <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.75rem' }}>#{data.me.rank}</Typography>
              </Stack>
            )}
          </SectionCard>
          <SectionCard title={t('gamification.leaderboard.rankings')} subtitle={t('gamification.leaderboard.participants', { n: formatNumber(data.total_participants ?? entries.length) })} icon={<LeaderboardRoundedIcon />}>
            <Stack component="ol" spacing={0.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {(rest.length ? rest : top).map((e) => <RankRow key={e.player_id} entry={e} fmt={fmt} />)}
              {data.me && !meVisible && <RankRow entry={data.me} fmt={fmt} sticky />}
            </Stack>
          </SectionCard>
        </Box>
      )}
    </>
  )
}
