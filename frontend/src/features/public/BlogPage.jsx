import { useEffect, useState } from 'react'
import { Box, Chip, Grid2 as Grid, InputAdornment, Pagination, Skeleton, Stack, TextField } from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import ArticleRoundedIcon from '@mui/icons-material/ArticleRounded'
import EmptyState from '../../components/feedback/EmptyState'
import useDebounce from '../../hooks/useDebounce'
import { PostCard } from './components/Cards'
import { useNavigation, useSiteQuery } from './lib/api'
import useSeo from './lib/useSeo'
import { PageBand, Reveal, SectionShell, SiteError } from './lib/ui'
import './i18n'

const PER_PAGE = 9

/** `/blog` — featured post, category/tag chips, search and pagination (state in the URL). */
export default function BlogPage() {
  const { t } = useTranslation()
  const { data: nav } = useNavigation()
  const [search, setSearch] = useSearchParams()
  const category = search.get('category') || ''
  const tag = search.get('tag') || ''
  const page = Number(search.get('page') || 1)
  const [term, setTerm] = useState(search.get('search') || '')
  const debounced = useDebounce(term.trim(), 350)

  const update = (patch) => {
    const next = new URLSearchParams(search)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in patch)) next.delete('page')
    setSearch(next, { replace: true })
  }
  useEffect(() => {
    if ((search.get('search') || '') !== debounced) update({ search: debounced })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  const q = search.get('search') || ''
  const posts = useSiteQuery(['posts', category, tag, q, page], (a) => a.posts({ category: category || undefined, tag: tag || undefined, search: q || undefined, page, per_page: PER_PAGE }), { keepPrevious: true })
  const cats = useSiteQuery(['blog-categories'], (a) => a.blogCategories(), { staleTime: 5 * 60 * 1000 })
  const tags = useSiteQuery(['blog-tags'], (a) => a.blogTags(), { staleTime: 5 * 60 * 1000 })
  useSeo(null, { fallbackTitle: `${t('site.blog.title')}${nav?.site?.site_name ? ` | ${nav.site.site_name}` : ''}`, fallbackDescription: t('site.blog.subtitle') })

  const rows = posts.data?.data || []
  const meta = posts.data?.meta
  const showFeatured = page === 1 && !category && !tag && !q && rows.length > 0
  const [featured, ...rest] = showFeatured ? rows : [null, ...rows]
  const categories = (cats.data || []).filter((c) => c.items_count !== 0)

  return (
    <>
      <PageBand eyebrow={t('site.blog.eyebrow')} title={t('site.blog.title')} subtitle={t('site.blog.subtitle')} />
      <SectionShell py={{ xs: 5, md: 8 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }} sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap role="group" aria-label={t('site.blog.allCategories')}>
            <Chip label={t('site.blog.allCategories')} clickable color={!category ? 'primary' : 'default'} variant={!category ? 'filled' : 'outlined'} onClick={() => update({ category: '' })} aria-pressed={!category} sx={{ fontWeight: 600 }} />
            {categories.map((c) => (
              <Chip key={c.id} label={c.name} clickable color={category === c.slug ? 'primary' : 'default'} variant={category === c.slug ? 'filled' : 'outlined'} onClick={() => update({ category: c.slug })} aria-pressed={category === c.slug} sx={{ fontWeight: 600 }} />
            ))}
          </Stack>
          <TextField
            size="small"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t('site.blog.search')}
            inputProps={{ 'aria-label': t('site.blog.search'), type: 'search' }}
            sx={{ width: { xs: '100%', md: 300 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> }}
          />
        </Stack>
        {(tags.data || []).length > 0 && (
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 5 }} role="group" aria-label={t('site.blog.tags')}>
            {tags.data.map((tg) => (
              <Chip key={tg.id} size="small" label={`#${tg.name}`} clickable variant={tag === tg.slug ? 'filled' : 'outlined'} color={tag === tg.slug ? 'secondary' : 'default'} onClick={() => update({ tag: tag === tg.slug ? '' : tg.slug })} onDelete={tag === tg.slug ? () => update({ tag: '' }) : undefined} aria-pressed={tag === tg.slug} />
            ))}
          </Stack>
        )}

        {posts.isLoading ? (
          <Stack spacing={3}>
            <Skeleton variant="rounded" height={380} sx={{ borderRadius: 6 }} />
            <Grid container spacing={2.5}>
              {[0, 1, 2].map((i) => (
                <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Skeleton variant="rounded" height={340} sx={{ borderRadius: 5 }} />
                </Grid>
              ))}
            </Grid>
          </Stack>
        ) : posts.isError ? (
          <SiteError onRetry={posts.refetch} />
        ) : !rows.length ? (
          <EmptyState icon={<ArticleRoundedIcon />} title={t('site.blog.empty')} description={t('site.blog.emptyText')} />
        ) : (
          <Box sx={{ opacity: posts.isPlaceholderData ? 0.6 : 1, transition: 'opacity .2s' }}>
            {featured && (
              <Reveal sx={{ mb: 3 }}>
                <PostCard post={featured} featured />
              </Reveal>
            )}
            <Grid container spacing={2.5}>
              {rest.map((p, i) => (
                <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Reveal delay={(i % 3) * 80} sx={{ height: '100%' }}>
                    <PostCard post={p} />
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
                    update({ page: String(p) })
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
