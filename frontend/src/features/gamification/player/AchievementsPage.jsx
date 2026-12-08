import { useMemo, useState } from 'react'
import { Box, Button, Chip, LinearProgress, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import StarsRoundedIcon from '@mui/icons-material/StarsRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, RingProgress, SectionCard } from '../../../components'
import useFormat from '../../../hooks/useFormat'
import { playerGamificationApi } from '../api'
import { BadgeMedal, LevelMedal, XpBar } from '../components/Medals'
import { SOURCE_ICONS, eventKey, tierColor } from '../lib/meta'

function Hero({ data }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber } = useFormat()
  const lvl = data.level || {}
  const c = lvl.color || theme.fc.brand.primary
  const prog = data.level_progress || {}
  const earned = data.badges?.earned_count ?? 0
  const total = data.badges?.total_count ?? 0
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 5,
        border: `1px solid ${alpha(c, 0.3)}`,
        background: `radial-gradient(80% 140% at 0% 0%, ${alpha(c, 0.28)} 0%, transparent 55%), ${theme.fc.gradients.hero}`,
        p: { xs: 2.5, md: 4 },
        mb: 3,
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 3, md: 4 }} alignItems={{ xs: 'center', md: 'center' }}>
        <LevelMedal level={lvl} size={128} />
        <Box sx={{ flex: 1, minWidth: 0, width: '100%', textAlign: { xs: 'center', md: 'start' } }}>
          <Typography variant="eyebrow" sx={{ color: c }}>
            {t('gamification.levelN', { n: lvl.number ?? 1 })}
          </Typography>
          <Typography variant="display2" component="p" sx={{ mt: 0.5 }}>
            {lvl.name || '—'}
          </Typography>
          <Box sx={{ mt: 2.5 }}>
            <XpBar percent={data.next_level ? prog.percent : 100} color={c} label={t('gamification.xp')} />
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }} spacing={2}>
              <Typography variant="body2" sx={{ fontWeight: 600 }} className="fc-num">
                {data.next_level ? t('gamification.achievements.xpProgress', { into: formatNumber(prog.xp_into_level), needed: formatNumber((prog.xp_into_level || 0) + (prog.xp_needed || 0)) }) : t('gamification.xpValue', { value: formatNumber(data.xp) })}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {data.next_level ? t('gamification.achievements.toNext', { xp: formatNumber(prog.xp_needed), level: data.next_level.name }) : t('gamification.achievements.maxLevel')}
              </Typography>
            </Stack>
          </Box>
        </Box>
        <Stack direction={{ xs: 'row', md: 'column' }} spacing={1.5} sx={{ width: { xs: '100%', md: 220 }, flexShrink: 0 }}>
          <HeroStat icon={<StarsRoundedIcon />} color={theme.palette.warning.main} label={t('gamification.achievements.totalPoints')} value={formatNumber(data.points)} />
          <HeroStat icon={<BoltRoundedIcon />} color={c} label={t('gamification.achievements.totalXp')} value={formatNumber(data.xp)} />
          <HeroStat icon={<MilitaryTechRoundedIcon />} color={theme.fc.brand.secondary} label={t('gamification.achievements.badgesEarned')} value={`${formatNumber(earned)}/${formatNumber(total)}`} />
        </Stack>
      </Stack>
    </Box>
  )
}

function HeroStat({ icon, color, label, value }) {
  const theme = useTheme()
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1, minWidth: 0, p: 1.25, borderRadius: 3, bgcolor: alpha(theme.fc.surface.paper, 0.55), border: `1px solid ${theme.fc.border}`, backdropFilter: 'blur(8px)' }}>
      <Box sx={{ width: 34, height: 34, borderRadius: 2, display: { xs: 'none', sm: 'grid' }, placeItems: 'center', color, bgcolor: alpha(color, 0.14), flexShrink: 0, '& svg': { fontSize: 20 } }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography variant="stat" className="fc-num" sx={{ fontSize: '1.375rem' }}>
          {value}
        </Typography>
      </Box>
    </Stack>
  )
}

function BadgeTile({ badge, locked }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatDate, formatNumber } = useFormat()
  const tc = tierColor(badge.tier)
  const pct = badge.progress?.percent ?? 0
  return (
    <Box
      tabIndex={0}
      aria-label={`${badge.name}${locked ? ` — ${t('gamification.achievements.lockedLabel')}` : ''}`}
      sx={{
        position: 'relative',
        p: 2,
        borderRadius: 4,
        textAlign: 'center',
        border: `1px solid ${locked ? theme.fc.border : alpha(tc, 0.35)}`,
        bgcolor: locked ? theme.fc.surface.sunken : theme.fc.surface.paper,
        background: locked ? undefined : `radial-gradient(100% 80% at 50% 0%, ${alpha(badge.color || tc, 0.16)} 0%, transparent 70%), ${theme.fc.surface.paper}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        transition: 'transform .2s, border-color .2s',
        '&:hover, &:focus-visible': { transform: 'translateY(-3px)', outline: 'none', borderColor: alpha(tc, 0.6), '& .fc-medal': { transform: locked ? 'none' : 'rotate(-6deg) scale(1.06)' } },
      }}
    >
      <Chip label={t(`gamification.tiers.${badge.tier}`, { defaultValue: badge.tier })} size="small" sx={{ position: 'absolute', top: 8, insetInlineEnd: 8, height: 20, fontSize: '0.65rem', fontWeight: 700, color: locked ? 'text.secondary' : tc, bgcolor: alpha(tc, locked ? 0.06 : 0.14) }} />
      <BadgeMedal badge={badge} locked={locked} size={76} sx={{ mt: 1 }} className="fc-medal" />
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5, lineHeight: 1.25 }}>
        {badge.name}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ minHeight: 32, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {badge.description}
      </Typography>
      {locked ? (
        <Box sx={{ width: '100%', mt: 'auto' }}>
          <LinearProgress variant="determinate" value={pct} aria-label={badge.name} sx={{ height: 6, borderRadius: 3 }} />
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
            <Typography variant="caption" color="text.secondary" className="fc-num">
              {t('gamification.achievements.progress', { current: formatNumber(badge.progress?.current ?? 0), target: formatNumber(badge.progress?.target ?? 0) })}
            </Typography>
            {pct >= 75 && (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t('gamification.achievements.almost')}
              </Typography>
            )}
          </Stack>
        </Box>
      ) : (
        <Stack direction="row" spacing={0.75} alignItems="center" justifyContent="center" sx={{ mt: 'auto' }} flexWrap="wrap" useFlexGap>
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
            {badge.awarded_at ? t('gamification.achievements.earnedOn', { date: formatDate(badge.awarded_at) }) : ''}
          </Typography>
          {badge.points_reward > 0 && <Chip size="small" label={t('gamification.achievements.reward', { points: formatNumber(badge.points_reward) })} sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, color: 'warning.main', bgcolor: alpha(theme.palette.warning.main, 0.12) }} />}
        </Stack>
      )}
    </Box>
  )
}

function BadgeCollection({ badges }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const [filter, setFilter] = useState('all')
  const earned = useMemo(() => badges?.earned || [], [badges])
  const locked = useMemo(() => badges?.locked || [], [badges])
  const total = badges?.total_count ?? earned.length + locked.length
  const secretLeft = Math.max(0, total - earned.length - locked.length)
  const list = useMemo(() => {
    const e = earned.map((b) => ({ b, locked: false }))
    const l = [...locked].sort((a, b) => (b.progress?.percent ?? 0) - (a.progress?.percent ?? 0)).map((b) => ({ b, locked: true }))
    if (filter === 'earned') return e
    if (filter === 'locked') return l
    return [...e, ...l]
  }, [earned, locked, filter])

  let empty = null
  if (!earned.length && !locked.length) empty = { title: t('gamification.achievements.noBadges'), description: t('gamification.achievements.noBadgesText') }
  else if (filter === 'earned' && !earned.length) empty = { title: t('gamification.achievements.noneEarned'), description: t('gamification.achievements.noneEarnedText') }
  else if (filter === 'locked' && !locked.length) empty = { title: t('gamification.achievements.allEarned'), description: t('gamification.achievements.allEarnedText') }

  return (
    <SectionCard
      title={t('gamification.achievements.collection')}
      subtitle={t('gamification.achievements.collectionSub', { earned: formatNumber(earned.length), total: formatNumber(total) })}
      icon={<MilitaryTechRoundedIcon />}
      action={
        <ToggleButtonGroup size="small" exclusive value={filter} onChange={(_, v) => v && setFilter(v)} aria-label={t('gamification.achievements.collection')}>
          <ToggleButton value="all">{t('gamification.achievements.filterAll')}</ToggleButton>
          <ToggleButton value="earned">{t('gamification.achievements.filterEarned')}</ToggleButton>
          <ToggleButton value="locked">{t('gamification.achievements.filterLocked')}</ToggleButton>
        </ToggleButtonGroup>
      }
      sx={{ '& > .MuiStack-root': { flexWrap: { xs: 'wrap', sm: 'nowrap' } } }}
    >
      {empty ? (
        <EmptyState compact icon={<MilitaryTechRoundedIcon />} {...empty} />
      ) : (
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', sm: 'repeat(3, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))', lg: 'repeat(5, minmax(0,1fr))' } }}>
          {list.map(({ b, locked: l }) => (
            <BadgeTile key={b.id} badge={b} locked={l} />
          ))}
        </Box>
      )}
      {secretLeft > 0 && filter !== 'earned' && (
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mt: 2, color: 'text.secondary' }}>
          <VisibilityOffRoundedIcon fontSize="small" />
          <Typography variant="body2">{t('gamification.achievements.secretLeft', { n: formatNumber(secretLeft) })}</Typography>
        </Stack>
      )}
    </SectionCard>
  )
}

function Transactions() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { formatNumber, formatRelative, formatDateTime } = useFormat()
  const q = useInfiniteQuery({
    queryKey: ['player', 'gamification', 'transactions'],
    queryFn: ({ pageParam }) => playerGamificationApi.transactions({ page: pageParam, per_page: 15 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last?.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })
  const rows = q.data?.pages.flatMap((p) => p.data) || []
  return (
    <SectionCard title={t('gamification.achievements.recent')} subtitle={t('gamification.achievements.recentSub')} icon={<ReceiptLongRoundedIcon />} flush={rows.length > 0}>
      {q.isLoading ? (
        <Stack spacing={1}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={52} />)}</Stack>
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : !rows.length ? (
        <EmptyState compact icon={<StarsRoundedIcon />} title={t('gamification.achievements.noTransactions')} description={t('gamification.achievements.noTransactionsText')} />
      ) : (
        <Box>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {rows.map((r) => {
              const Icon = SOURCE_ICONS[r.source_type] || StarsRoundedIcon
              const positive = r.points >= 0
              const col = positive ? theme.palette.success.main : theme.palette.error.main
              return (
                <Stack component="li" key={r.id} direction="row" spacing={1.5} alignItems="center" sx={{ px: { xs: 2, md: 2.5 }, py: 1.25, borderTop: `1px solid ${theme.fc.border}` }}>
                  <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.1), flexShrink: 0 }}>
                    <Icon fontSize="small" />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {t(eventKey(r.event_key), { defaultValue: r.reason || r.event_key })}
                    </Typography>
                    <Tooltip title={formatDateTime(r.created_at)}>
                      <Typography variant="caption" color="text.secondary">{formatRelative(r.created_at)}</Typography>
                    </Tooltip>
                  </Box>
                  <Stack alignItems="flex-end" sx={{ flexShrink: 0 }}>
                    <Typography variant="body2" className="fc-num" sx={{ fontWeight: 800, color: col }}>
                      {positive ? '+' : ''}
                      {t('gamification.ptsValue', { value: formatNumber(r.points) })}
                    </Typography>
                    {r.xp > 0 && (
                      <Typography variant="caption" color="text.secondary" className="fc-num">
                        +{t('gamification.xpValue', { value: formatNumber(r.xp) })}
                      </Typography>
                    )}
                  </Stack>
                </Stack>
              )
            })}
          </Box>
          {q.hasNextPage && (
            <Box sx={{ p: 1.5, textAlign: 'center', borderTop: `1px solid ${theme.fc.border}` }}>
              <Button variant="text" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>
                {q.isFetchingNextPage ? t('common.loading') : t('gamification.achievements.loadMore')}
              </Button>
            </Box>
          )}
        </Box>
      )}
    </SectionCard>
  )
}

function HeroSkeleton() {
  return (
    <Box sx={{ mb: 3 }}>
      <Skeleton variant="rounded" height={220} sx={{ borderRadius: 5, mb: 3 }} />
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2,1fr)', md: 'repeat(5,1fr)' } }}>
        {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} variant="rounded" height={200} sx={{ borderRadius: 4 }} />)}
      </Box>
    </Box>
  )
}

/** Player achievements: level hero, badge collection, point ledger. */
export default function AchievementsPage() {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const q = useQuery({ queryKey: ['player', 'gamification', 'summary'], queryFn: playerGamificationApi.summary })
  const data = q.data
  const nextPct = data?.level_progress?.percent ?? 0
  return (
    <>
      <PageHeader title={t('gamification.achievements.title')} subtitle={t('gamification.achievements.subtitle')} />
      {q.isLoading ? (
        <HeroSkeleton />
      ) : q.isError ? (
        <SectionCard><ErrorState error={q.error} onRetry={() => q.refetch()} /></SectionCard>
      ) : (
        <>
          <Hero data={data} />
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(320px, 1fr)' }, alignItems: 'start' }}>
            <BadgeCollection badges={data.badges} />
            <Stack spacing={3}>
              {data.next_level && (
                <SectionCard variant="accent">
                  <Stack direction="row" spacing={2} alignItems="center">
                    <RingProgress value={nextPct} size={92} thickness={9} color={data.next_level.color || undefined} aria-label={t('gamification.achievements.nextLevel', { level: data.next_level.name })} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="eyebrow" color="text.secondary">{t('gamification.levelN', { n: data.next_level.number })}</Typography>
                      <Typography variant="h5" noWrap>{data.next_level.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{t('gamification.achievements.toNext', { xp: formatNumber(data.level_progress?.xp_needed ?? 0), level: data.next_level.name })}</Typography>
                    </Box>
                  </Stack>
                </SectionCard>
              )}
              <Transactions />
            </Stack>
          </Box>
        </>
      )}
    </>
  )
}
