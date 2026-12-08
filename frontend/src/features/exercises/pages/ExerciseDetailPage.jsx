import { useEffect } from 'react'
import { Box, Button, Card, Grid2 as Grid, Skeleton, Stack } from '@mui/material'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, flipInRtl } from '../../../components'
import usePageTitle from '../../../hooks/usePageTitle'
import { useCan } from '../../../app/AuthProvider'
import useLibrary from '../lib/useLibrary'
import ExerciseDetailView from '../components/ExerciseDetailView'
import PageFrame from '../components/PageFrame'
import '../i18n'

/** Sets/restores `<meta name="description">` for public SEO. */
export function useMetaDescription(content) {
  useEffect(() => {
    if (!content) return undefined
    let tag = document.querySelector('meta[name="description"]')
    const created = !tag
    if (!tag) {
      tag = document.createElement('meta')
      tag.setAttribute('name', 'description')
      document.head.appendChild(tag)
    }
    const prev = tag.getAttribute('content')
    tag.setAttribute('content', content)
    return () => {
      if (created) tag.remove()
      else if (prev !== null) tag.setAttribute('content', prev)
    }
  }, [content])
}

export function DetailPageSkeleton() {
  return (
    <Box aria-busy="true">
      <Card sx={{ p: { xs: 2, md: 3 }, mb: 3 }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Skeleton variant="rounded" sx={{ aspectRatio: '16 / 10', height: 'auto', borderRadius: 4 }} />
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Skeleton width={100} height={14} />
            <Skeleton width="80%" height={56} />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              {[90, 110, 80].map((w) => (
                <Skeleton key={w} variant="rounded" width={w} height={28} />
              ))}
            </Stack>
            <Skeleton width="100%" height={18} sx={{ mt: 2 }} />
            <Skeleton width="90%" height={18} />
          </Grid>
        </Grid>
      </Card>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ p: 3 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Stack key={i} direction="row" spacing={1.5} sx={{ mb: 1.5 }}>
                <Skeleton variant="circular" width={28} height={28} />
                <Skeleton width="70%" />
              </Stack>
            ))}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 3 }}>
            <Skeleton variant="rounded" height={320} />
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

/** Exercise detail (player / coach / public). */
export default function ExerciseDetailPage() {
  const { t } = useTranslation()
  const { idOrSlug } = useParams()
  const lib = useLibrary()
  const canLog = useCan('training.log')
  const query = useQuery({
    queryKey: [...lib.keyBase, 'exercise', idOrSlug],
    queryFn: ({ signal }) => lib.api.exercise(idOrSlug, { signal }),
    retry: (n, err) => err?.status !== 404 && n < 2,
  })
  const ex = query.data
  usePageTitle(lib.isPublic ? ex?.seo_title || ex?.name : ex?.name)
  useMetaDescription(lib.isPublic ? ex?.seo_description || ex?.description : null)

  const back = (
    <Button color="inherit" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />} component={RouterLink} to={lib.basePath} sx={{ color: 'text.secondary', mb: 1.5, marginInlineStart: -1 }}>
      {t('exercises.detail.backToLibrary')}
    </Button>
  )

  return (
    <PageFrame isPublic={lib.isPublic}>
      {back}
      {query.isLoading ? (
        <DetailPageSkeleton />
      ) : query.isError ? (
        <Card>
          {query.error?.status === 404 ? (
            <EmptyState title={t('exercises.detail.notFound')} description={t('exercises.detail.notFoundText')} action={{ label: t('exercises.detail.backToLibrary'), component: RouterLink, to: lib.basePath }} />
          ) : (
            <ErrorState error={query.error} onRetry={query.refetch} />
          )}
        </Card>
      ) : (
        <ExerciseDetailView
          exercise={ex}
          isPublic={lib.isPublic}
          linkFor={(item) => `${lib.basePath}/${lib.isPublic ? item.slug : item.id}`}
          historyPath={lib.portal === 'player' && canLog ? `/player/exercises/${ex.id}/history` : null}
        />
      )}
    </PageFrame>
  )
}
