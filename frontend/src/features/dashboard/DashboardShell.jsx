import { Box, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { shellApi } from '../../api/shell'
import { useAuth } from '../../app/AuthProvider'
import { useBranding } from '../../app/theme/ThemeProvider'
import usePageTitle from '../../hooks/usePageTitle'
import useFormat from '../../hooks/useFormat'
import StatCard from '../../components/display/StatCard'
import SectionCard from '../../components/display/SectionCard'
import EmptyState from '../../components/feedback/EmptyState'
import ErrorState from '../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../components/feedback/LoadingState'
import { flipInRtl } from '../../components/rtl'
import useNavItems from '../../layouts/shell/useNavItems'

function greetingKey() {
  const h = new Date().getHours()
  if (h < 12) return 'dashboard.goodMorning'
  if (h < 18) return 'dashboard.goodAfternoon'
  return 'dashboard.goodEvening'
}

/** Hero banner with greeting, date and an optional visual slot (e.g. a RingProgress). */
export function WelcomeHero({ eyebrow, subtitle, aside }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { user } = useAuth()
  const { formatDate } = useFormat()
  const first = user?.first_name || user?.name?.split(' ')[0] || ''
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 5,
        border: `1px solid ${alpha(theme.fc.brand.secondary, 0.25)}`,
        background: theme.fc.gradients.hero,
        p: { xs: 2.5, md: 4 },
        mb: 3,
      }}
    >
      <Box aria-hidden sx={{ position: 'absolute', insetInlineEnd: -80, top: -80, width: 280, height: 280, borderRadius: '50%', border: `28px solid ${alpha(theme.fc.brand.primary, 0.08)}` }} />
      <Box aria-hidden sx={{ position: 'absolute', insetInlineEnd: 40, bottom: -120, width: 220, height: 220, borderRadius: '50%', border: `18px solid ${alpha(theme.fc.brand.secondary, 0.1)}` }} />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }} justifyContent="space-between" sx={{ position: 'relative' }}>
        <Box>
          <Typography variant="eyebrow" sx={{ color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
            {eyebrow} · {formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}
          </Typography>
          <Typography variant="display2" component="h1" sx={{ mt: 1 }}>
            {first ? t('dashboard.greetingWithName', { greeting: t(greetingKey()), name: first }) : t(greetingKey())}
          </Typography>
          {subtitle && (
            <Typography variant="body1" color="text.secondary" sx={{ mt: 1, maxWidth: 560 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {aside}
      </Stack>
    </Box>
  )
}

/** Grid of shortcut tiles for every registered & permitted nav item (excluding the dashboard itself). */
export function QuickLinks({ nav, exclude = [] }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const items = useNavItems(nav)
    .flatMap((g) => g.items)
    .filter((i) => !exclude.includes(i.key))
  if (!items.length) return null
  return (
    <SectionCard title={t('dashboard.quickLinks')}>
      <Grid container spacing={1.5}>
        {items.slice(0, 8).map((i) => {
          const Icon = i.icon
          return (
            <Grid key={i.key} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Box
                component={RouterLink}
                to={i.path}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 1.5,
                  borderRadius: 3,
                  border: `1px solid ${theme.fc.border}`,
                  color: 'text.primary',
                  textDecoration: 'none',
                  transition: 'all .15s',
                  '&:hover': { borderColor: alpha(theme.fc.brand.primary, 0.4), bgcolor: alpha(theme.fc.brand.primary, 0.04), '& .arrow': { opacity: 1, transform: 'none' } },
                }}
              >
                <Box sx={{ width: 36, height: 36, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.secondary, 0.14), color: theme.palette.secondary.main }}>{Icon && <Icon fontSize="small" />}</Box>
                <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
                  {t(i.labelKey)}
                </Typography>
                <ArrowForwardRoundedIcon className="arrow" fontSize="small" sx={{ opacity: 0, transform: 'translateX(-4px)', transition: 'all .15s', color: 'text.secondary', ...flipInRtl }} />
              </Box>
            </Grid>
          )
        })}
      </Grid>
    </SectionCard>
  )
}

/**
 * Loads `GET /{portal}/dashboard`. Renders `data.stats` (`[{ key, label, value, unit?, delta?, trend?: number[] }]`)
 * as StatCards when present; otherwise a calm placeholder. Errors never break the page.
 */
export function useDashboard(portal) {
  return useQuery({ queryKey: ['dashboard', portal], queryFn: () => shellApi.dashboard(portal), retry: false })
}

export function DashboardStats({ query }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  if (query.isLoading) return <CardsSkeleton count={4} />
  if (query.isError) {
    if (query.error?.status === 404 || query.error?.status === 0) {
      return (
        <SectionCard variant="sunken">
          <EmptyState compact icon={<InsightsRoundedIcon />} title={t('dashboard.notReadyTitle')} description={t('dashboard.notReadyText')} />
        </SectionCard>
      )
    }
    return (
      <SectionCard>
        <ErrorState error={query.error} onRetry={() => query.refetch()} compact />
      </SectionCard>
    )
  }
  const stats = Array.isArray(query.data?.stats) ? query.data.stats : []
  if (!stats.length) {
    return (
      <SectionCard variant="sunken">
        <EmptyState compact icon={<InsightsRoundedIcon />} title={t('dashboard.noStatsTitle')} description={t('dashboard.noStatsText')} />
      </SectionCard>
    )
  }
  return (
    <Grid container spacing={2}>
      {stats.map((s, i) => (
        <Grid key={s.key || i} size={{ xs: 12, sm: 6, lg: stats.length >= 4 ? 3 : 12 / stats.length }}>
          <StatCard
            label={s.label}
            value={typeof s.value === 'number' ? formatNumber(s.value, { compact: s.value >= 100000 }) : s.value}
            unit={s.unit}
            delta={s.delta}
            sparkline={s.trend}
            variant={i === 0 ? 'hero' : 'default'}
            color={['primary', 'secondary', 'info', 'success'][i % 4]}
          />
        </Grid>
      ))}
    </Grid>
  )
}

/** Sets the dashboard document title. */
export function useDashboardTitle() {
  const { t } = useTranslation()
  const { appName } = useBranding()
  usePageTitle(`${t('nav.dashboard')}`)
  return appName
}
