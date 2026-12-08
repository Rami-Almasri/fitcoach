import { Box, Button, Stack, Typography, alpha, useTheme } from '@mui/material'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import SectionCard from '../../../components/display/SectionCard'
import RingProgress from '../../../components/display/RingProgress'
import ErrorState from '../../../components/feedback/ErrorState'
import { CardsSkeleton } from '../../../components/feedback/LoadingState'
import { flipInRtl } from '../../../components/rtl'
import { humanize } from '../shared/constants'
import { myGymApi } from '../api'

/** Where each onboarding step can be completed (unknown keys fall back to My gym). */
const STEP_LINKS = {
  info: '/admin/my-gym#gym-sec-info',
  logo: '/admin/branding',
  branding: '/admin/branding',
  hours: '/admin/my-gym#gym-sec-hours',
  localization: '/admin/my-gym#gym-sec-localization',
  first_coach: '/admin/coaches/new',
  first_player: '/admin/players/new',
}

/** Setup checklist with progress ring, driven by GET /admin/my-gym/onboarding. */
export default function OnboardingCard({ hideWhenComplete = false, compact = false }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const navigate = useNavigate()
  const q = useQuery({ queryKey: ['admin', 'my-gym', 'onboarding'], queryFn: myGymApi.onboarding })
  if (q.isLoading) return <CardsSkeleton count={1} height={220} />
  if (q.isError) return <SectionCard><ErrorState compact error={q.error} onRetry={() => q.refetch()} /></SectionCard>
  const d = q.data || {}
  if (hideWhenComplete && d.is_complete) return null
  const steps = d.steps || []
  const go = (key) => {
    const to = STEP_LINKS[key] || '/admin/my-gym'
    const [path, hash] = to.split('#')
    navigate(path)
    if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
  }
  return (
    <SectionCard variant={d.is_complete ? 'default' : 'accent'} icon={<RocketLaunchRoundedIcon fontSize="small" />} title={t('admin.onboarding.title')} subtitle={d.is_complete ? t('admin.onboarding.complete') : t('admin.onboarding.subtitle', { done: d.completed ?? 0, total: d.total ?? steps.length })}>
      <Stack direction={{ xs: 'column', sm: compact ? 'column' : 'row' }} spacing={3} alignItems={{ sm: compact ? 'stretch' : 'center' }}>
        <Box sx={{ display: 'grid', placeItems: 'center' }}>
          <RingProgress value={d.percent ?? 0} size={compact ? 120 : 140} thickness={12} caption={t('admin.onboarding.ready')} aria-label={t('admin.onboarding.title')} />
        </Box>
        <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
          {steps.map((s) => (
            <Box
              key={s.key}
              component={s.completed ? 'div' : 'button'}
              type={s.completed ? undefined : 'button'}
              onClick={s.completed ? undefined : () => go(s.key)}
              sx={{
                all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', px: 1.25, py: 0.9, borderRadius: 2.5,
                border: `1px solid ${s.completed ? 'transparent' : theme.fc.border}`,
                cursor: s.completed ? 'default' : 'pointer',
                bgcolor: s.completed ? alpha(theme.palette.success.main, 0.06) : 'transparent',
                '&:hover': s.completed ? {} : { borderColor: alpha(theme.fc.brand.primary, 0.5), '& .go': { opacity: 1 } },
                '&:focus-visible': { boxShadow: theme.fc.focusRing },
              }}
            >
              {s.completed ? <CheckCircleRoundedIcon fontSize="small" color="success" /> : <RadioButtonUncheckedRoundedIcon fontSize="small" sx={{ color: 'text.disabled' }} />}
              <Typography variant="body2" sx={{ flex: 1, fontWeight: 600, color: s.completed ? 'text.secondary' : 'text.primary', textDecoration: s.completed ? 'line-through' : 'none' }}>
                {t(`admin.onboarding.steps.${s.key}`, { defaultValue: humanize(s.key) })}
              </Typography>
              {!s.completed && <ArrowForwardRoundedIcon className="go" fontSize="small" sx={{ opacity: 0.5, color: 'primary.main', ...flipInRtl }} />}
            </Box>
          ))}
        </Stack>
      </Stack>
      {!d.is_complete && !compact && (
        <Button size="small" sx={{ mt: 2 }} onClick={() => go(steps.find((s) => !s.completed)?.key)} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />}>
          {t('admin.onboarding.next')}
        </Button>
      )}
    </SectionCard>
  )
}
