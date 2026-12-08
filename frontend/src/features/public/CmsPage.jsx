import { Fragment } from 'react'
import { Alert, Box, Container, Grid2 as Grid, Skeleton } from '@mui/material'
import { useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { isNotFound, useSiteQuery } from './lib/api'
import { useHeaderOverlay } from './lib/chrome'
import useSeo from './lib/useSeo'
import { BrandBackdrop, DarkZone, PageBand, SiteError, SiteNotFound } from './lib/ui'
import { SELF_TONED, sectionRenderers } from './sections'
import './i18n'

/** Branded skeleton: dark hero block + content placeholders. */
export function CmsPageSkeleton() {
  useHeaderOverlay(true)
  return (
    <Box aria-busy="true">
      <DarkZone>
        <Box sx={{ position: 'relative', minHeight: { xs: '70svh', md: '78vh' }, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
          <BrandBackdrop intensity={0.6} />
          <Container maxWidth="xl" sx={{ position: 'relative', pb: 10 }}>
            <Skeleton variant="text" sx={{ fontSize: '5rem', width: { xs: '90%', md: '60%' } }} />
            <Skeleton variant="text" sx={{ fontSize: '5rem', width: { xs: '70%', md: '45%' } }} />
            <Skeleton variant="text" sx={{ fontSize: '1.25rem', width: { xs: '80%', md: '35%' }, mt: 2 }} />
            <Skeleton variant="rounded" width={200} height={56} sx={{ mt: 4, borderRadius: 3 }} />
          </Container>
        </Box>
      </DarkZone>
      <Container maxWidth="lg" sx={{ py: 10 }}>
        <Skeleton variant="text" sx={{ fontSize: '3rem', width: 320, mb: 4 }} />
        <Grid container spacing={2.5}>
          {[0, 1, 2, 3].map((i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
              <Skeleton variant="rounded" height={220} sx={{ borderRadius: 5 }} />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  )
}

/** Renders a list of CMS sections through the registry (unknown types skipped; tones alternate). */
export function SectionList({ sections = [] }) {
  const known = sections.filter((s) => s && sectionRenderers[s.type] && s.is_visible !== false)
  let plain = 0
  return known.map((s, i) => {
    const Renderer = sectionRenderers[s.type]
    let tone
    if (s.type === 'stats' && known[i - 1]?.type === 'hero') tone = 'dark'
    else if (!SELF_TONED.has(s.type)) tone = plain++ % 2 === 1 ? 'sunken' : 'default'
    return (
      <Fragment key={s.id ?? i}>
        <Renderer data={s.data || {}} section={s} index={i} tone={tone} />
      </Fragment>
    )
  })
}

/**
 * CMS page renderer: `GET /public/pages/{slug}` (+ `?preview_token=`) → sections.
 * Pages that don't open with a hero get a dark title band. Unknown slugs → branded 404 (or `notFound`).
 * @param {{ slug?: string, notFound?: React.ReactNode }} props
 */
export default function CmsPage({ slug: slugProp, notFound }) {
  const params = useParams()
  const [search] = useSearchParams()
  const { t } = useTranslation()
  const slug = (slugProp || params.slug || 'home').toLowerCase()
  const previewToken = search.get('preview_token')
  const valid = /^[a-z0-9-]+$/.test(slug)
  const query = useSiteQuery(['page', slug, previewToken || ''], (a) => a.page(slug, previewToken), { enabled: valid })
  const page = query.data
  useSeo(page?.seo, { fallbackTitle: page?.title })

  if (!valid || isNotFound(query.error)) return notFound ?? <SiteNotFound />
  if (query.isLoading) return <CmsPageSkeleton />
  if (query.isError || !page) return <SiteError onRetry={query.refetch} />

  const sections = (page.sections || []).filter((s) => sectionRenderers[s.type] && s.is_visible !== false)
  const opensWithHero = sections[0]?.type === 'hero'
  return (
    <Box>
      {previewToken && (
        <Alert severity="warning" variant="filled" role="status" sx={{ position: 'fixed', bottom: 16, insetInline: 0, mx: 'auto', width: 'fit-content', zIndex: 1300, boxShadow: 6, maxWidth: 'calc(100% - 32px)' }}>
          {t('site.previewBanner')}
        </Alert>
      )}
      {opensWithHero ? <OverlayOn /> : <PageBand title={page.title} compact={page.type === 'legal'} />}
      <SectionList sections={sections} />
    </Box>
  )
}

function OverlayOn() {
  useHeaderOverlay(true)
  return null
}
