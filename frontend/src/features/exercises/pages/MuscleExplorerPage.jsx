import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, Chip, Fade, FormControlLabel, Grid2 as Grid, IconButton, Pagination, Skeleton, Stack, SwipeableDrawer, Switch,
  ToggleButton, ToggleButtonGroup, Typography, alpha, useMediaQuery, useTheme,
} from '@mui/material'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SectionCard } from '../../../components'
import { BodyMap, useBodyMapRegions } from '../bodymap'
import useLibrary from '../lib/useLibrary'
import ExerciseCard, { ExerciseCardSkeleton } from '../components/ExerciseCard'
import { MuscleDot } from '../components/meta'
import PageFrame from '../components/PageFrame'
import '../i18n'

const baseSlug = (slug = '') => slug.replace(/-(left|right)$/, '')

function RegionExercises({ region, lib }) {
  const { t } = useTranslation()
  const [role, setRole] = useState('all')
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [region.id, role])
  const query = useQuery({
    queryKey: [...lib.keyBase, 'region-exercises', region.id, role, page],
    queryFn: ({ signal }) => lib.api.regionExercises(region.id, { role: role === 'all' ? undefined : role, page, per_page: 8 }, { signal }),
    placeholderData: keepPreviousData,
  })
  const rows = query.data?.data || []
  const meta = query.data?.meta
  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
        <Typography variant="overline" color="text.secondary">
          {t('exercises.explorer.exercises')}
          {meta?.total !== undefined ? ` · ${meta.total}` : ''}
        </Typography>
        <ToggleButtonGroup size="small" exclusive value={role} onChange={(_, v) => v && setRole(v)} aria-label={t('exercises.admin.fields.role')}>
          {['all', 'primary', 'secondary'].map((r) => (
            <ToggleButton key={r} value={r} sx={{ px: 1.5, py: 0.25 }}>
              {t(`exercises.role.${r}`)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      {query.isError ? (
        <ErrorState compact error={query.error} onRetry={query.refetch} />
      ) : query.isLoading ? (
        <Grid container spacing={1.5}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6 }}>
              <ExerciseCardSkeleton />
            </Grid>
          ))}
        </Grid>
      ) : !rows.length ? (
        <EmptyState compact title={t('exercises.explorer.noExercises')} description={t('exercises.explorer.noExercisesText')} action={{ label: t('exercises.explorer.browseAll'), component: RouterLink, to: lib.basePath }} />
      ) : (
        <>
          <Grid container spacing={1.5} sx={{ opacity: query.isPlaceholderData ? 0.6 : 1, transition: 'opacity .2s' }}>
            {rows.map((ex, i) => (
              <Grid key={ex.id} size={{ xs: 12, sm: 6 }} sx={{ animation: `fcFadeUp .35s ${i * 40}ms both` }}>
                <ExerciseCard
                  exercise={ex}
                  to={`${lib.basePath}/${lib.isPublic ? ex.slug : ex.id}`}
                  footer={
                    ex.target?.role && (
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip size="small" color={ex.target.role === 'primary' ? 'primary' : 'default'} variant={ex.target.role === 'primary' ? 'filled' : 'outlined'} label={t(`exercises.role.${ex.target.role}`)} />
                        {ex.target.activation !== null && ex.target.activation !== undefined && (
                          <Box sx={{ flex: 1, height: 4, borderRadius: 2, bgcolor: 'action.selected', overflow: 'hidden' }}>
                            <Box sx={{ width: `${ex.target.activation}%`, height: '100%', bgcolor: 'primary.main', borderRadius: 2 }} />
                          </Box>
                        )}
                      </Stack>
                    )
                  }
                />
              </Grid>
            ))}
          </Grid>
          {meta?.last_page > 1 && (
            <Stack alignItems="center" sx={{ mt: 2 }}>
              <Pagination count={meta.last_page} page={page} onChange={(_, p) => setPage(p)} shape="rounded" size="small" />
            </Stack>
          )}
        </>
      )}
    </Box>
  )
}

function RegionPanel({ region, musclesById, lib, onClose }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const color = region.muscles?.[0]?.color || theme.fc.brand.primary
  return (
    <Box>
      <Stack direction="row" alignItems="flex-start" spacing={1.5}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="eyebrow" sx={{ color }}>
            {t(`exercises.bodyMap.${region.view}`)}
          </Typography>
          <Typography variant="display3" component="h2" sx={{ mt: 0.5 }}>
            {region.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {t('exercises.bodyMap.exerciseCount', { count: region.exercise_count || 0 })}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label={t('exercises.explorer.close')}>
          <CloseRoundedIcon />
        </IconButton>
      </Stack>

      {region.muscles?.length > 0 && (
        <Box sx={{ mt: 2.5 }}>
          <Typography variant="overline" color="text.secondary">
            {t('exercises.explorer.muscles')}
          </Typography>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {region.muscles.map((m) => {
              const info = musclesById[m.id]
              return (
                <Box key={m.id} sx={{ p: 1.5, borderRadius: 3, bgcolor: alpha(m.color || color, 0.07), border: `1px solid ${alpha(m.color || color, 0.2)}` }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <MuscleDot color={m.color} />
                    <Typography variant="subtitle2">{m.name}</Typography>
                  </Stack>
                  {info?.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {info.description}
                    </Typography>
                  )}
                </Box>
              )
            })}
          </Stack>
        </Box>
      )}

      <Box sx={{ mt: 3 }}>
        <RegionExercises region={region} lib={lib} />
      </Box>
    </Box>
  )
}

/** Muscle explorer (player "Muscle map", coach explorer, public /muscles). */
export default function MuscleExplorerPage() {
  const theme = useTheme()
  const { t } = useTranslation()
  const lib = useLibrary()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const [params, setParams] = useSearchParams()
  const [heat, setHeat] = useState(false)
  const [view, setView] = useState('front')
  const map = useBodyMapRegions({ isPublic: lib.isPublic })
  const musclesQuery = useQuery({ queryKey: [...lib.keyBase, 'muscles', 'flat'], queryFn: ({ signal }) => lib.api.muscles({}, { signal }), staleTime: 5 * 60 * 1000 })
  const musclesById = useMemo(() => Object.fromEntries((musclesQuery.data || []).map((m) => [m.id, m])), [musclesQuery.data])

  const selectedSlug = params.get('region')
  const region = map.regions.find((r) => r.slug === selectedSlug) || null
  useEffect(() => {
    if (region && region.view !== view && (region.view === 'front' || region.view === 'back')) setView(region.view)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region?.id])

  const select = (r) => {
    const next = new URLSearchParams(params)
    if (r) next.set('region', r.slug)
    else next.delete('region')
    setParams(next, { replace: true })
  }

  const intensity = useMemo(() => {
    if (!heat) return undefined
    const max = Math.max(1, ...map.regions.map((r) => r.exercise_count || 0))
    return Object.fromEntries(map.regions.map((r) => [r.id, (r.exercise_count || 0) / max]))
  }, [heat, map.regions])

  const popular = useMemo(() => {
    const seen = new Set()
    return [...map.regions]
      .sort((a, b) => (b.exercise_count || 0) - (a.exercise_count || 0))
      .filter((r) => {
        const k = baseSlug(r.slug)
        if (seen.has(k) || !r.exercise_count) return false
        seen.add(k)
        return true
      })
      .slice(0, 8)
  }, [map.regions])

  const title = lib.portal === 'coach' ? t('exercises.explorer.coachTitle') : t('exercises.explorer.title')

  const prompt = (
    <Stack spacing={2.5}>
      <EmptyState compact icon={<TouchAppRoundedIcon />} title={t('exercises.explorer.pickPrompt')} description={t('exercises.explorer.pickPromptText')} />
      <Box>
        <Typography variant="overline" color="text.secondary">
          {t('exercises.explorer.popular')}
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
          {map.isLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="rounded" width={110} height={30} />)
            : popular.map((r) => (
                <Chip
                  key={r.id}
                  clickable
                  onClick={() => select(r)}
                  icon={<MuscleDot color={r.muscles?.[0]?.color} />}
                  label={`${r.muscles?.[0]?.name || r.name} · ${r.exercise_count}`}
                  sx={{ height: 32, px: 0.5, '& .MuiChip-icon': { marginInlineStart: 1 } }}
                />
              ))}
        </Stack>
      </Box>
    </Stack>
  )

  return (
    <PageFrame isPublic={lib.isPublic}>
      <PageHeader
        eyebrow={t('exercises.bodyMap.title')}
        title={title}
        subtitle={t('exercises.explorer.subtitle')}
        actions={
          <Button variant="outlined" color="inherit" startIcon={<GridViewRoundedIcon />} component={RouterLink} to={lib.basePath}>
            {t('exercises.explorer.browseAll')}
          </Button>
        }
      />
      {map.error && !map.regions.length ? (
        <SectionCard>
          <ErrorState error={map.error} onRetry={map.refetch} />
        </SectionCard>
      ) : (
        <Grid container spacing={{ xs: 2, md: 3 }} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 5, lg: 5 }} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
            <SectionCard variant="hero" padding={{ xs: 2, md: 3 }}>
              <Box sx={{ maxWidth: { xs: 280, sm: 340, md: 380 }, mx: 'auto' }}>
                <BodyMap
                  public={lib.isPublic}
                  regions={map.regions.length ? map.regions : undefined}
                  view={view}
                  onViewChange={setView}
                  selected={region ? [region.id] : []}
                  onSelect={(ids, r) => select(ids.length ? r : null)}
                  intensity={intensity}
                  intensityKey="region"
                  legend={heat}
                />
              </Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
                <FormControlLabel
                  control={<Switch checked={heat} onChange={(e) => setHeat(e.target.checked)} />}
                  label={<Typography variant="body2" sx={{ fontWeight: 600 }}>{t('exercises.explorer.heatmap')}</Typography>}
                  title={t('exercises.explorer.heatmapHint')}
                  sx={{ m: 0 }}
                />
                {region && (
                  <Button size="small" color="inherit" onClick={() => select(null)}>
                    {t('exercises.explorer.clear')}
                  </Button>
                )}
              </Stack>
            </SectionCard>
          </Grid>
          {isDesktop ? (
            <Grid size={{ md: 7, lg: 7 }}>
              <SectionCard padding={{ xs: 2, md: 3 }} sx={{ minHeight: 480 }}>
                {region ? (
                  <Fade in key={region.id} timeout={350}>
                    <Box sx={{ animation: `fcFadeUp .35s ${theme.fc.ease} both` }}>
                      <RegionPanel region={region} musclesById={musclesById} lib={lib} onClose={() => select(null)} />
                    </Box>
                  </Fade>
                ) : (
                  prompt
                )}
              </SectionCard>
            </Grid>
          ) : (
            <Grid size={12}>
              {!region && <SectionCard>{prompt}</SectionCard>}
            </Grid>
          )}
        </Grid>
      )}
      {!isDesktop && (
        <SwipeableDrawer
          anchor="bottom"
          open={Boolean(region)}
          onOpen={() => {}}
          onClose={() => select(null)}
          disableSwipeToOpen
          PaperProps={{ sx: { maxHeight: '85vh', borderTopLeftRadius: 24, borderTopRightRadius: 24, px: 2, pb: 'calc(24px + env(safe-area-inset-bottom))' } }}
        >
          <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider', mx: 'auto', my: 1.25 }} />
          {region && <RegionPanel region={region} musclesById={musclesById} lib={lib} onClose={() => select(null)} />}
        </SwipeableDrawer>
      )}
    </PageFrame>
  )
}
