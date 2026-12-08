import { Avatar, Box, Button, Chip, Container, Grid2 as Grid, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import MarkdownView from '../../components/display/MarkdownView'
import { flipInRtl } from '../../components/rtl'
import { formatDate } from '../../utils/format'
import { PostCard } from './components/Cards'
import { isNotFound, useSiteQuery } from './lib/api'
import { useHeaderOverlay } from './lib/chrome'
import useSeo from './lib/useSeo'
import { BrandBackdrop, DarkZone, Eyebrow, Reveal, SectionHeading, SectionShell, SiteError, SiteNotFound } from './lib/ui'
import { proseSx } from './sections/BasicSections'
import './i18n'

function PostSkeleton() {
  useHeaderOverlay(true)
  return (
    <>
      <DarkZone>
        <Box sx={{ position: 'relative', pt: { xs: 14, md: 18 }, pb: 14, overflow: 'hidden' }}>
          <BrandBackdrop intensity={0.6} />
          <Container maxWidth="md" sx={{ position: 'relative' }}>
            <Skeleton variant="text" sx={{ fontSize: '4rem', width: '90%' }} />
            <Skeleton variant="text" sx={{ fontSize: '4rem', width: '60%' }} />
            <Skeleton variant="text" sx={{ width: 240, mt: 2 }} />
          </Container>
        </Box>
      </DarkZone>
      <Container maxWidth="md" sx={{ py: 6 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} variant="text" sx={{ fontSize: '1.25rem' }} />
        ))}
      </Container>
    </>
  )
}

/** `/blog/:slug` — article layout with cover, meta, markdown body, tags and related posts. */
export default function BlogPostPage() {
  const { slug } = useParams()
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const query = useSiteQuery(['post', slug], (a) => a.post(slug))
  const post = query.data
  useSeo(post?.seo, { fallbackTitle: post?.title, fallbackDescription: post?.excerpt })
  useHeaderOverlay(Boolean(post))

  if (isNotFound(query.error)) return <SiteNotFound title={t('site.blog.notFound')} />
  if (query.isLoading) return <PostSkeleton />
  if (query.isError || !post) return <SiteError onRetry={query.refetch} />

  const date = post.published_at ? formatDate(post.published_at, { locale: i18n.language, dateStyle: 'long' }) : null
  return (
    <Box component="article">
      <DarkZone>
        <Box component="header" sx={{ position: 'relative', color: '#fff', overflow: 'hidden', pt: { xs: 13, md: 17 }, pb: post.cover_url ? { xs: 16, md: 22 } : { xs: 7, md: 10 } }}>
          <BrandBackdrop intensity={0.7} />
          <Container maxWidth="md" sx={{ position: 'relative' }}>
            <Button component={RouterLink} to="/blog" color="inherit" size="small" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />} sx={{ mb: 3, color: alpha('#fff', 0.7) }}>
              {t('site.blog.backToBlog')}
            </Button>
            <Reveal>
              {post.category && (
                <Box component={RouterLink} to={`/blog?category=${post.category.slug}`} sx={{ textDecoration: 'none' }}>
                  <Eyebrow>{post.category.name}</Eyebrow>
                </Box>
              )}
              <Typography variant="display1" component="h1" sx={{ mt: 2, fontSize: { xs: '2.75rem', md: '4.5rem' }, textWrap: 'balance' }}>
                {post.title}
              </Typography>
              {post.excerpt && <Typography sx={{ mt: 2.5, fontSize: { xs: '1.125rem', md: '1.3rem' }, color: alpha('#fff', 0.75), lineHeight: 1.55 }}>{post.excerpt}</Typography>}
              <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 4, color: alpha('#fff', 0.75) }} flexWrap="wrap" useFlexGap>
                {post.author && (
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Avatar src={post.author.avatar_url || undefined} alt="" sx={{ width: 40, height: 40, background: theme.fc.gradients.secondary, color: '#fff' }}>
                      {post.author.name?.[0]}
                    </Avatar>
                    <Typography sx={{ fontWeight: 600, color: '#fff' }}>{post.author.name}</Typography>
                  </Stack>
                )}
                {date && (
                  <Typography variant="body2" component="time" dateTime={post.published_at}>
                    {date}
                  </Typography>
                )}
                {post.reading_minutes ? (
                  <Typography variant="body2" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                    <ScheduleRoundedIcon sx={{ fontSize: 16 }} /> {t('site.blog.minRead', { count: post.reading_minutes })}
                  </Typography>
                ) : null}
              </Stack>
            </Reveal>
          </Container>
        </Box>
      </DarkZone>
      {post.cover_url && (
        <Container maxWidth="lg" sx={{ mt: { xs: -12, md: -17 }, position: 'relative' }}>
          <Reveal>
            <Box component="img" src={post.cover_url} alt="" sx={{ display: 'block', width: '100%', aspectRatio: '21 / 9', objectFit: 'cover', borderRadius: { xs: '20px', md: '32px' }, boxShadow: '0 40px 100px -40px rgba(0,0,0,0.6)' }} />
          </Reveal>
        </Container>
      )}
      <Container maxWidth="md" sx={{ py: { xs: 6, md: 9 } }}>
        <Box sx={{ ...proseSx(theme), color: 'text.secondary', '& > div > p:first-of-type': { fontSize: { xs: '1.1875rem', md: '1.3125rem' }, color: 'text.primary' } }}>
          <MarkdownView source={post.content || ''} />
        </Box>
        {post.tags?.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 6, pt: 4, borderTop: `1px solid ${theme.fc.border}` }} aria-label={t('site.blog.tags')}>
            {post.tags.map((tg) => (
              <Chip key={tg.id} label={`#${tg.name}`} component={RouterLink} to={`/blog?tag=${tg.slug}`} clickable variant="outlined" />
            ))}
          </Stack>
        )}
      </Container>
      {post.related?.length > 0 && (
        <SectionShell tone="sunken">
          <SectionHeading heading={t('site.blog.related')} />
          <Grid container spacing={2.5}>
            {post.related.slice(0, 3).map((p) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <PostCard post={p} />
              </Grid>
            ))}
          </Grid>
        </SectionShell>
      )}
    </Box>
  )
}
