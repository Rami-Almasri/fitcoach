import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge, Box, Button, Card, Chip, Divider, Drawer, Grid2 as Grid, IconButton, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup,
  Typography, alpha, useMediaQuery, useTheme,
} from '@mui/material'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import AccessibilityNewRoundedIcon from '@mui/icons-material/AccessibilityNewRounded'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, PageHeader, SearchInput } from '../../../components'
import useLibrary from '../lib/useLibrary'
import ExerciseCard, { ExerciseCardSkeleton, ExerciseListItem } from '../components/ExerciseCard'
import { CategoryIcon, MuscleDot, TrackingIcon } from '../components/meta'
import PageFrame from '../components/PageFrame'
import { storageGet, storageSet } from '../../../utils/storage'
import '../i18n'

/** URL key → API param. Values are comma separated lists in the URL. */
const FACETS = [
  { key: 'muscle', param: 'muscle_id' },
  { key: 'equipment', param: 'equipment_ids' },
  { key: 'category', param: 'category_id' },
  { key: 'difficulty', param: 'difficulty' },
  { key: 'tracking', param: 'tracking_type' },
  { key: 'mechanic', param: 'mechanic' },
  { key: 'pattern', param: 'movement_pattern_id' },
]
const VIEW_KEY = 'fc_exlib_view'
const PER_PAGE = 24

const list = (v) => (v ? v.split(',').filter(Boolean) : [])

function useFacetState() {
  const [params, setParams] = useSearchParams()
  const values = useMemo(() => Object.fromEntries(FACETS.map((f) => [f.key, list(params.get(f.key))])), [params])
  const search = params.get('q') || ''
  const sort = params.get('sort') || 'name'
  const update = (mutate) => {
    const next = new URLSearchParams(params)
    mutate(next)
    setParams(next, { replace: true })
  }
  return {
    values,
    search,
    sort,
    setSearch: (q) => update((n) => (q ? n.set('q', q) : n.delete('q'))),
    setSort: (s) => update((n) => (s && s !== 'name' ? n.set('sort', s) : n.delete('sort'))),
    toggle: (key, value) =>
      update((n) => {
        const cur = list(n.get(key))
        const v = String(value)
        const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]
        next.length ? n.set(key, next.join(',')) : n.delete(key)
      }),
    clear: () => update((n) => FACETS.forEach((f) => n.delete(f.key))),
    activeCount: FACETS.reduce((n, f) => n + values[f.key].length, 0),
  }
}

function FacetChip({ selected, onClick, label, icon, color }) {
  const theme = useTheme()
  const c = color || theme.palette.primary.main
  return (
    <Chip
      clickable
      onClick={onClick}
      icon={icon}
      label={label}
      aria-pressed={selected}
      variant={selected ? 'filled' : 'outlined'}
      sx={{
        height: 32,
        fontWeight: 600,
        transition: 'all .15s',
        ...(selected && { bgcolor: alpha(c, 0.16), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'text.primary', borderColor: alpha(c, 0.4), border: '1px solid' }),
        '& .MuiChip-icon': { marginInlineStart: 1, fontSize: 16 },
      }}
    />
  )
}

function FacetSection({ title, children }) {
  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="overline" color="text.secondary" component="h3">
        {title}
      </Typography>
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
        {children}
      </Stack>
    </Box>
  )
}

function FiltersPanel({ facets, state }) {
  const { t } = useTranslation()
  const sel = (key, v) => state.values[key].includes(String(v))
  if (!facets) return null
  return (
    <Box>
      {facets.muscles?.length > 0 && (
        <Box sx={{ py: 2 }}>
          <Typography variant="overline" color="text.secondary" component="h3">
            {t('exercises.facets.muscle')}
          </Typography>
          <Stack spacing={1.25} sx={{ mt: 1 }}>
            {facets.muscles.map((m) => (
              <Stack key={m.id} direction="row" spacing={0.75} useFlexGap flexWrap="wrap" alignItems="center">
                <FacetChip selected={sel('muscle', m.id)} onClick={() => state.toggle('muscle', m.id)} label={m.name} icon={<MuscleDot color={m.color} />} color={m.color} />
                {(m.children || []).map((c) => (
                  <Chip
                    key={c.id}
                    size="small"
                    clickable
                    onClick={() => state.toggle('muscle', c.id)}
                    label={c.name}
                    variant={sel('muscle', c.id) ? 'filled' : 'outlined'}
                    color={sel('muscle', c.id) ? 'primary' : 'default'}
                    sx={{ fontWeight: 500 }}
                  />
                ))}
              </Stack>
            ))}
          </Stack>
        </Box>
      )}
      <Divider />
      <FacetSection title={t('exercises.facets.difficulty')}>
        {(facets.difficulties || []).map((d) => (
          <FacetChip key={d} selected={sel('difficulty', d)} onClick={() => state.toggle('difficulty', d)} label={t(`exercises.difficulty.${d}`)} />
        ))}
      </FacetSection>
      <Divider />
      <FacetSection title={t('exercises.facets.equipment')}>
        {(facets.equipment || []).map((e) => (
          <FacetChip key={e.id} selected={sel('equipment', e.id)} onClick={() => state.toggle('equipment', e.id)} label={e.name} />
        ))}
      </FacetSection>
      <Divider />
      <FacetSection title={t('exercises.facets.category')}>
        {(facets.categories || []).map((c) => (
          <FacetChip key={c.id} selected={sel('category', c.id)} onClick={() => state.toggle('category', c.id)} label={c.name} icon={<CategoryIcon icon={c.icon} sx={{ color: `${c.color} !important` }} />} color={c.color} />
        ))}
      </FacetSection>
      <Divider />
      <FacetSection title={t('exercises.facets.tracking')}>
        {(facets.tracking_types || []).map((tt) => (
          <FacetChip key={tt.value} selected={sel('tracking', tt.value)} onClick={() => state.toggle('tracking', tt.value)} label={t(`exercises.tracking.${tt.value}`)} icon={<TrackingIcon type={tt.value} />} />
        ))}
      </FacetSection>
      <Divider />
      <FacetSection title={t('exercises.facets.mechanic')}>
        {(facets.mechanics || []).map((m) => (
          <FacetChip key={m} selected={sel('mechanic', m)} onClick={() => state.toggle('mechanic', m)} label={t(`exercises.mechanic.${m}`)} />
        ))}
      </FacetSection>
      {facets.movement_patterns?.length > 0 && (
        <>
          <Divider />
          <FacetSection title={t('exercises.facets.pattern')}>
            {facets.movement_patterns.map((p) => (
              <FacetChip key={p.id} selected={sel('pattern', p.id)} onClick={() => state.toggle('pattern', p.id)} label={p.name} />
            ))}
          </FacetSection>
        </>
      )}
    </Box>
  )
}

/** Labels for active filter chips. */
function useActiveChips(facets, state) {
  const { t } = useTranslation()
  return useMemo(() => {
    if (!facets) return []
    const flatMuscles = (facets.muscles || []).flatMap((m) => [m, ...(m.children || [])])
    const find = (rows, id) => rows?.find((r) => String(r.id) === String(id))?.name
    const out = []
    state.values.muscle.forEach((v) => out.push({ key: 'muscle', v, label: find(flatMuscles, v) }))
    state.values.equipment.forEach((v) => out.push({ key: 'equipment', v, label: find(facets.equipment, v) }))
    state.values.category.forEach((v) => out.push({ key: 'category', v, label: find(facets.categories, v) }))
    state.values.pattern.forEach((v) => out.push({ key: 'pattern', v, label: find(facets.movement_patterns, v) }))
    state.values.difficulty.forEach((v) => out.push({ key: 'difficulty', v, label: t(`exercises.difficulty.${v}`) }))
    state.values.tracking.forEach((v) => out.push({ key: 'tracking', v, label: t(`exercises.tracking.${v}`) }))
    state.values.mechanic.forEach((v) => out.push({ key: 'mechanic', v, label: t(`exercises.mechanic.${v}`) }))
    return out.filter((c) => c.label)
  }, [facets, state.values, t])
}

/** Exercise library browse page (player / coach / public). */
export default function ExerciseLibraryPage() {
  const theme = useTheme()
  const { t } = useTranslation()
  const lib = useLibrary()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const state = useFacetState()
  const [drawer, setDrawer] = useState(false)
  const [view, setViewState] = useState(() => storageGet(VIEW_KEY) || 'grid')
  const setView = (v) => {
    if (!v) return
    setViewState(v)
    storageSet(VIEW_KEY, v)
  }

  const facetsQuery = useQuery({ queryKey: [...lib.keyBase, 'filters'], queryFn: ({ signal }) => lib.api.filters({ signal }), staleTime: 5 * 60 * 1000 })
  const facets = facetsQuery.data
  const chips = useActiveChips(facets, state)

  const apiParams = useMemo(() => {
    const p = { search: state.search || undefined, sort: state.sort, per_page: PER_PAGE }
    FACETS.forEach((f) => {
      if (state.values[f.key].length) p[f.param] = state.values[f.key].join(',')
    })
    return p
  }, [state.search, state.sort, state.values])

  const query = useInfiniteQuery({
    queryKey: [...lib.keyBase, 'exercises', apiParams],
    queryFn: ({ pageParam, signal }) => lib.api.exercises({ ...apiParams, page: pageParam }, { signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last?.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })
  const rows = useMemo(() => query.data?.pages.flatMap((p) => p.data) || [], [query.data])
  const total = query.data?.pages?.[0]?.meta?.total

  const sentinel = useRef(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el || !query.hasNextPage) return undefined
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && !query.isFetchingNextPage && query.fetchNextPage(), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage, rows.length])

  const linkFor = (ex) => `${lib.basePath}/${lib.isPublic ? ex.slug : ex.id}`
  const sorts = facets?.sorts || ['name', '-usage_count', '-created_at', 'difficulty']
  const filtered = state.activeCount > 0 || Boolean(state.search)

  return (
    <PageFrame isPublic={lib.isPublic}>
      <PageHeader
        title={t('exercises.title')}
        subtitle={lib.isPublic ? t('exercises.publicSubtitle') : t('exercises.subtitle')}
        actions={
          lib.explorerPath && (
            <Button variant="soft" startIcon={<AccessibilityNewRoundedIcon />} component={RouterLink} to={lib.explorerPath}>
              {t('exercises.openMuscleMap')}
            </Button>
          )
        }
      />

      <Card sx={{ p: { xs: 1.5, md: 2 }, mb: 2, position: 'sticky', top: { xs: 68, md: 76 }, zIndex: 3, bgcolor: alpha(theme.palette.background.paper, 0.86), backdropFilter: 'blur(14px)' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} alignItems={{ sm: 'center' }}>
          <SearchInput value={state.search} onChange={state.setSearch} placeholder={t('exercises.searchPlaceholder')} sx={{ width: { xs: '100%', sm: 300, md: 360 }, flexShrink: 0 }} />
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, justifyContent: { sm: 'flex-end' } }}>
            <TextField select fullWidth={false} size="small" label={t('exercises.sort')} value={state.sort} onChange={(e) => state.setSort(e.target.value)} sx={{ minWidth: 160, flex: { xs: 1, sm: '0 0 auto' } }}>
              {sorts.map((s) => (
                <MenuItem key={s} value={s}>
                  {t(`exercises.sorts.${s}`, { defaultValue: s })}
                </MenuItem>
              ))}
            </TextField>
            <Badge badgeContent={state.activeCount} color="primary">
              <Button variant="outlined" color="inherit" startIcon={<TuneRoundedIcon />} onClick={() => setDrawer(true)} sx={{ height: 40 }}>
                {t('exercises.filters')}
              </Button>
            </Badge>
            <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => setView(v)} sx={{ display: { xs: 'none', sm: 'flex' } }}>
              <ToggleButton value="grid" aria-label={t('exercises.gridView')} sx={{ px: 1.25 }}>
                <GridViewRoundedIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="list" aria-label={t('exercises.listView')} sx={{ px: 1.25 }}>
                <ViewListRoundedIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>
        {facets?.difficulties && (
          <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" alignItems="center" sx={{ mt: 1.5 }}>
            {facets.difficulties.map((d) => (
              <FacetChip key={d} selected={state.values.difficulty.includes(d)} onClick={() => state.toggle('difficulty', d)} label={t(`exercises.difficulty.${d}`)} />
            ))}
            {chips.filter((c) => c.key !== 'difficulty').map((c) => (
              <Chip key={`${c.key}-${c.v}`} label={c.label} onDelete={() => state.toggle(c.key, c.v)} color="primary" variant="outlined" sx={{ height: 32 }} />
            ))}
            {state.activeCount > 0 && (
              <Button size="small" color="inherit" onClick={state.clear} startIcon={<CloseRoundedIcon fontSize="small" />} sx={{ color: 'text.secondary' }}>
                {t('common.clearFilters')}
              </Button>
            )}
          </Stack>
        )}
      </Card>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, minHeight: 20 }} aria-live="polite">
        {typeof total === 'number' ? t('exercises.resultCount', { count: total }) : ''}
      </Typography>

      {query.isError ? (
        <Card>
          <ErrorState error={query.error} onRetry={query.refetch} />
        </Card>
      ) : query.isLoading ? (
        <Grid container spacing={2}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Grid key={i} size={view === 'list' ? 12 : { xs: 12, sm: 6, md: 4, lg: 3 }}>
              <ExerciseCardSkeleton list={view === 'list'} />
            </Grid>
          ))}
        </Grid>
      ) : !rows.length ? (
        <Card>
          {filtered ? (
            <EmptyState icon={<SearchOffRoundedIcon />} title={t('exercises.noResults')} description={t('exercises.noResultsText')} action={{ label: t('common.clearFilters'), onClick: () => (state.clear(), state.setSearch('')) }} />
          ) : (
            <EmptyState title={t('exercises.emptyLibrary')} description={t('exercises.emptyLibraryText')} action={lib.explorerPath ? { label: t('exercises.openMuscleMap'), component: RouterLink, to: lib.explorerPath } : undefined} />
          )}
        </Card>
      ) : view === 'list' ? (
        <Stack spacing={1}>
          {rows.map((ex) => (
            <ExerciseListItem key={ex.id} exercise={ex} to={linkFor(ex)} />
          ))}
        </Stack>
      ) : (
        <Grid container spacing={2}>
          {rows.map((ex, i) => (
            <Grid key={ex.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }} sx={{ animation: `fcFadeUp .35s ${(i % PER_PAGE) * 25}ms both` }}>
              <ExerciseCard exercise={ex} to={linkFor(ex)} />
            </Grid>
          ))}
        </Grid>
      )}

      {rows.length > 0 && (
        <Stack alignItems="center" sx={{ mt: 3 }} ref={sentinel}>
          {query.hasNextPage ? (
            <Button variant="outlined" color="inherit" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
              {query.isFetchingNextPage ? t('common.loading') : t('exercises.loadMore')}
            </Button>
          ) : (
            <Typography variant="caption" color="text.disabled">
              {t('exercises.endOfList')}
            </Typography>
          )}
        </Stack>
      )}

      <Drawer
        anchor={isDesktop ? 'right' : 'bottom'}
        open={drawer}
        onClose={() => setDrawer(false)}
        PaperProps={{ sx: isDesktop ? { width: 420, maxWidth: '100vw' } : { maxHeight: '88vh', borderTopLeftRadius: 24, borderTopRightRadius: 24 } }}
      >
        <Stack sx={{ height: '100%' }}>
          <Stack direction="row" alignItems="center" sx={{ px: 2.5, py: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h5" sx={{ flex: 1 }}>
              {t('exercises.filtersTitle')}
            </Typography>
            <IconButton onClick={() => setDrawer(false)} aria-label={t('common.close')}>
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
          <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5 }}>
            {facetsQuery.isError ? <ErrorState compact error={facetsQuery.error} onRetry={facetsQuery.refetch} /> : <FiltersPanel facets={facets} state={state} />}
          </Box>
          <Stack direction="row" spacing={1} sx={{ p: 2, borderTop: 1, borderColor: 'divider', pb: 'calc(16px + env(safe-area-inset-bottom))' }}>
            <Button color="inherit" variant="outlined" onClick={state.clear} disabled={!state.activeCount} sx={{ flex: 1 }}>
              {t('common.clearFilters')}
            </Button>
            <Button variant="contained" onClick={() => setDrawer(false)} sx={{ flex: 2 }}>
              {t('exercises.showResults')}
              {typeof total === 'number' ? ` · ${total}` : ''}
            </Button>
          </Stack>
        </Stack>
      </Drawer>
    </PageFrame>
  )
}
