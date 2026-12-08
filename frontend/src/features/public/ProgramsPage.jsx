import { Box, Chip, Grid2 as Grid, Pagination, Skeleton, Stack, Typography } from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import EmptyState from '../../components/feedback/EmptyState'
import { ProgramCard } from './components/Cards'
import { useNavigation, useSiteQuery } from './lib/api'
import useSeo from './lib/useSeo'
import { PageBand, Reveal, SectionShell, SiteError } from './lib/ui'
import './i18n'

const LEVELS = ['beginner', 'intermediate', 'advanced', 'all_levels']

function FilterChips({ label, value, options, onChange }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap role="group" aria-label={label}>
      <Typography variant="eyebrow" color="text.secondary" sx={{ marginInlineEnd: 1 }}>
        {label}
      </Typography>
      {options.map((o) => (
        <Chip
          key={o.value || 'any'}
          label={o.label}
          clickable
          color={value === o.value ? 'primary' : 'default'}
          variant={value === o.value ? 'filled' : 'outlined'}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          sx={{ fontWeight: 600 }}
        />
      ))}
    </Stack>
  )
}

/** `/programs` — marketplace listing with difficulty and free/paid filters. */
export default function ProgramsPage() {
  const { t } = useTranslation()
  const { data: nav } = useNavigation()
  const [search, setSearch] = useSearchParams()
  const difficulty = search.get('difficulty') || ''
  const price = search.get('price') || ''
  const page = Number(search.get('page') || 1)
  const params = {
    page,
    per_page: 12,
    filter: {
      difficulty: difficulty || undefined,
      price: price === 'free' ? { to: 0 } : price === 'paid' ? { from: 0.01 } : undefined,
    },
  }
  const query = useSiteQuery(['programs', difficulty, price, page], (a) => a.programs(params), { keepPrevious: true })
  const programs = query.data?.data || []
  const meta = query.data?.meta
  useSeo(null, { fallbackTitle: `${t('site.programs.title')}${nav?.site?.site_name ? ` | ${nav.site.site_name}` : ''}`, fallbackDescription: t('site.programs.subtitle') })

  const set = (key, value) => {
    const next = new URLSearchParams(search)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearch(next, { replace: true })
  }

  return (
    <>
      <PageBand eyebrow={t('site.programs.eyebrow')} title={t('site.programs.title')} subtitle={t('site.programs.subtitle')} />
      <SectionShell py={{ xs: 5, md: 8 }}>
        <Stack spacing={2} sx={{ mb: 5 }}>
          <FilterChips label={t('site.programs.difficulty')} value={difficulty} onChange={(v) => set('difficulty', v)} options={[{ value: '', label: t('site.programs.any') }, ...LEVELS.map((l) => ({ value: l, label: t(`site.programs.levels.${l}`) }))]} />
          <FilterChips
            label={t('site.programs.price')}
            value={price}
            onChange={(v) => set('price', v)}
            options={[
              { value: '', label: t('site.programs.any') },
              { value: 'free', label: t('site.programs.free') },
              { value: 'paid', label: t('site.programs.paid') },
            ]}
          />
        </Stack>
        {query.isLoading ? (
          <Grid container spacing={2.5}>
            {[0, 1, 2].map((i) => (
              <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
                <Skeleton variant="rounded" height={380} sx={{ borderRadius: 5 }} />
              </Grid>
            ))}
          </Grid>
        ) : query.isError ? (
          <SiteError onRetry={query.refetch} />
        ) : !programs.length ? (
          <EmptyState icon={<FitnessCenterRoundedIcon />} title={t('site.programs.empty')} description={t('site.programs.emptyText')} />
        ) : (
          <Box sx={{ opacity: query.isPlaceholderData ? 0.6 : 1, transition: 'opacity .2s' }}>
            <Grid container spacing={2.5}>
              {programs.map((p, i) => (
                <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Reveal delay={(i % 3) * 80} sx={{ height: '100%' }}>
                    <ProgramCard program={p} />
                  </Reveal>
                </Grid>
              ))}
            </Grid>
            {meta?.last_page > 1 && (
              <Stack alignItems="center" sx={{ mt: 6 }}>
                <Pagination
                  count={meta.last_page}
                  page={page}
                  shape="rounded"
                  onChange={(_, p) => {
                    const next = new URLSearchParams(search)
                    next.set('page', String(p))
                    setSearch(next)
                    window.scrollTo({ top: 0 })
                  }}
                />
              </Stack>
            )}
          </Box>
        )}
      </SectionShell>
    </>
  )
}
