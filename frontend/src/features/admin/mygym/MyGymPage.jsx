import { useEffect } from 'react'
import { Box, Button, Stack } from '@mui/material'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import ApartmentRoundedIcon from '@mui/icons-material/ApartmentRounded'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, useCan } from '../../../app/AuthProvider'
import ErrorState from '../../../components/feedback/ErrorState'
import EmptyState from '../../../components/feedback/EmptyState'
import { DetailSkeleton } from '../../../components/feedback/LoadingState'
import SectionCard from '../../../components/display/SectionCard'
import { AdminPageHeader } from '../shared/ui'
import GymEditor from '../gyms/GymEditor'
import { GymHero } from '../gyms/GymDetailPage'
import OnboardingCard from './OnboardingCard'
import { myGymApi } from '../api'

/** Gym owner's own gym: hero, onboarding checklist and the shared gym editor. */
export default function MyGymPage() {
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()
  const canEdit = useCan('gyms.update')
  const canBrand = useCan('branding.manage')
  const location = useLocation()
  const platformMode = user?.is_super_admin && !user?.gym
  const q = useQuery({ queryKey: ['admin', 'my-gym'], queryFn: myGymApi.get, enabled: !platformMode, retry: false })

  useEffect(() => {
    if (!q.data || !location.hash) return
    const el = document.getElementById(location.hash.slice(1))
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200)
  }, [q.data, location.hash])

  return (
    <Box>
      <AdminPageHeader
        title={t('admin.myGym.title')}
        subtitle={t('admin.myGym.subtitle')}
        actions={canBrand && !platformMode ? <Button variant="outlined" color="inherit" startIcon={<PaletteRoundedIcon />} component={RouterLink} to="/admin/branding">{t('nav.branding')}</Button> : null}
      />
      {platformMode && (
        <SectionCard variant="sunken">
          <EmptyState icon={<ApartmentRoundedIcon />} title={t('admin.myGym.pickGymTitle')} description={t('admin.myGym.pickGymText')} action={{ label: t('nav.gyms'), to: '/admin/gyms', component: RouterLink }} />
        </SectionCard>
      )}
      {!platformMode && q.isLoading && <DetailSkeleton />}
      {!platformMode && q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      {q.data && (
        <Stack spacing={3}>
          <GymHero gym={q.data} />
          <OnboardingCard />
          {canEdit ? (
            <GymEditor key={q.data.updated_at} mode="mine" gym={q.data} api={myGymApi} onSaved={() => refreshUser().catch(() => {})} />
          ) : (
            <SectionCard variant="sunken">
              <EmptyState compact title={t('admin.myGym.readOnly')} />
            </SectionCard>
          )}
        </Stack>
      )}
    </Box>
  )
}
