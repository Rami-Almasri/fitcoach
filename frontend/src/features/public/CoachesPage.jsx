import { Grid2 as Grid, Skeleton } from '@mui/material'
import { useTranslation } from 'react-i18next'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import EmptyState from '../../components/feedback/EmptyState'
import { CoachCard } from './components/Cards'
import { useNavigation, useSiteQuery } from './lib/api'
import useSeo from './lib/useSeo'
import { PageBand, Reveal, SectionShell, SiteError } from './lib/ui'
import './i18n'

/** `/coaches` — public coach directory. */
export default function CoachesPage() {
  const { t } = useTranslation()
  const { data: nav } = useNavigation()
  const query = useSiteQuery(['coaches'], (a) => a.coaches())
  const coaches = query.data?.data || []
  useSeo(null, { fallbackTitle: `${t('site.coaches.title')}${nav?.site?.site_name ? ` | ${nav.site.site_name}` : ''}`, fallbackDescription: t('site.coaches.subtitle') })
  return (
    <>
      <PageBand eyebrow={t('site.coaches.eyebrow')} title={t('site.coaches.title')} subtitle={t('site.coaches.subtitle')} />
      <SectionShell>
        {query.isLoading ? (
          <Grid container spacing={2.5}>
            {[0, 1, 2, 3].map((i) => (
              <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
                <Skeleton variant="rounded" sx={{ aspectRatio: '4 / 5', height: 'auto', borderRadius: 5 }} />
              </Grid>
            ))}
          </Grid>
        ) : query.isError ? (
          <SiteError onRetry={query.refetch} />
        ) : !coaches.length ? (
          <EmptyState icon={<GroupsRoundedIcon />} title={t('site.coaches.empty')} description={t('site.coaches.emptyText')} />
        ) : (
          <Grid container spacing={2.5}>
            {coaches.map((c, i) => (
              <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                <Reveal delay={(i % 4) * 80} sx={{ height: '100%' }}>
                  <CoachCard coach={c} />
                </Reveal>
              </Grid>
            ))}
          </Grid>
        )}
      </SectionShell>
    </>
  )
}
