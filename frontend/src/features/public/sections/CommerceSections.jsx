import { Box, Button, Chip, Grid2 as Grid, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import { flipInRtl } from '../../../components/rtl'
import { formatCurrency } from '../../../utils/format'
import { useBootstrap } from '../../../app/BootstrapProvider'
import { CoachCard, ProgramCard } from '../components/Cards'
import { DarkZone, INK, Reveal, SectionHeading, SectionShell } from '../lib/ui'

/** Grid column size for n cards (max 4 per row on desktop). */
const colSize = (n) => (n >= 4 ? 3 : n === 3 ? 4 : n === 2 ? 6 : 12)

function ViewAll({ to }) {
  const { t } = useTranslation()
  return (
    <Button component={RouterLink} to={to} color="inherit" endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ flexShrink: 0, fontWeight: 700 }}>
      {t('site.viewAll')}
    </Button>
  )
}

function usePlanPrice() {
  const { t, i18n } = useTranslation()
  return (plan) => {
    const n = Number(plan.price)
    const amount = formatCurrency(n, plan.currency, { locale: i18n.language, minimumFractionDigits: 0, maximumFractionDigits: n % 1 ? 2 : 0 })
    const interval = plan.billing_interval
    let suffix = ''
    if (interval === 'one_time') suffix = t('site.pricing.interval.one_time')
    else if (interval && (plan.interval_count || 1) > 1) suffix = t('site.pricing.every', { count: plan.interval_count, unit: t(`site.pricing.units.${interval}`, { defaultValue: interval }) })
    else if (interval) suffix = t(`site.pricing.interval.${interval}`, { defaultValue: `/ ${interval}` })
    return { amount, suffix }
  }
}

export function PricingSection({ data, tone }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { data: boot } = useBootstrap()
  const price = usePlanPrice()
  const plans = data.plans || []
  const highlighted = plans.length >= 2 ? 1 : -1
  const joinTo = boot?.registration_enabled ? '/register' : '/contact'
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} subheading={data.subheading} align="center" />
      {!plans.length ? (
        <Typography color="text.secondary" textAlign="center">
          {t('site.pricing.empty')}
        </Typography>
      ) : (
        <Grid container spacing={2.5} justifyContent="center" alignItems="stretch">
          {plans.map((plan, i) => {
            const hot = i === highlighted
            const { amount, suffix } = price(plan)
            const card = (
              <Box
                sx={{
                  position: 'relative',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  p: { xs: 3, md: 3.5 },
                  borderRadius: '28px',
                  border: `1px solid ${hot ? alpha(theme.fc.brand.primary, 0.6) : theme.fc.border}`,
                  bgcolor: hot ? INK : 'background.paper',
                  color: hot ? '#fff' : 'inherit',
                  overflow: 'hidden',
                  boxShadow: hot ? theme.fc.glow(theme.fc.brand.primary, 0.35) : 'none',
                  transform: { md: hot ? 'translateY(-12px)' : 'none' },
                  transition: `transform .35s ${theme.fc.ease}, border-color .35s`,
                  '&:hover': { borderColor: alpha(theme.fc.brand.primary, 0.6) },
                }}
              >
                {hot && <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: `radial-gradient(90% 60% at 100% 0%, ${alpha(theme.fc.brand.secondary, 0.45)} 0%, transparent 60%), radial-gradient(70% 50% at 0% 100%, ${alpha(theme.fc.brand.primary, 0.2)} 0%, transparent 60%)` }} />}
                <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ minHeight: 32 }}>
                    <Typography variant="eyebrow" component="h3" sx={{ fontSize: '0.8125rem', color: hot ? theme.fc.brand.primary : 'text.secondary' }}>
                      {plan.name}
                    </Typography>
                    {hot && <Chip size="small" label={t('site.pricing.popular')} sx={{ '&&': { fontWeight: 800, bgcolor: theme.fc.brand.primary, color: theme.fc.brand.primaryContrast } }} />}
                  </Stack>
                  <Box sx={{ mt: 2.5, display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1 }}>
                    <Typography component="p" sx={{ fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: { xs: '3rem', md: '3.5rem' }, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                      {amount}
                    </Typography>
                    {suffix && (
                      <Typography component="span" sx={{ color: hot ? alpha('#fff', 0.65) : 'text.secondary', fontWeight: 600 }}>
                        {suffix}
                      </Typography>
                    )}
                  </Box>
                  {plan.description && (
                    <Typography variant="body2" sx={{ mt: 1.5, color: hot ? alpha('#fff', 0.7) : 'text.secondary' }}>
                      {plan.description}
                    </Typography>
                  )}
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
                    {plan.trial_days > 0 && <Chip size="small" variant="outlined" label={t('site.pricing.trial', { count: plan.trial_days })} sx={{ color: 'inherit' }} />}
                    {plan.duration_days > 0 && <Chip size="small" variant="outlined" label={t('site.pricing.valid', { count: plan.duration_days })} sx={{ color: 'inherit' }} />}
                  </Stack>
                  <Box sx={{ my: 3, height: '1px', bgcolor: hot ? alpha('#fff', 0.1) : theme.fc.border }} />
                  <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0, mb: 4 }}>
                    {(plan.features || []).map((f, k) => (
                      <Stack key={k} component="li" direction="row" spacing={1.25} alignItems="flex-start">
                        <Box sx={{ mt: '2px', width: 20, height: 20, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: hot ? theme.fc.brand.primary : alpha(theme.fc.brand.primary, 0.16), color: hot ? theme.fc.brand.primaryContrast : theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>
                          <CheckRoundedIcon sx={{ fontSize: 14 }} />
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {f}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                  <Button fullWidth size="large" variant={hot ? 'contained' : 'outlined'} color={hot ? 'primary' : 'inherit'} component={RouterLink} to={joinTo} sx={{ mt: 'auto', minHeight: 52 }}>
                    {t('site.pricing.join')}
                  </Button>
                </Box>
              </Box>
            )
            return (
              <Grid key={plan.id} size={{ xs: 12, sm: 6, md: colSize(plans.length) }}>
                <Reveal delay={i * 80} sx={{ height: '100%' }}>
                  {hot ? <DarkZone>{card}</DarkZone> : card}
                </Reveal>
              </Grid>
            )
          })}
        </Grid>
      )}
    </SectionShell>
  )
}

export function CoachesSection({ data, tone }) {
  const coaches = data.coaches || []
  if (!coaches.length) return null
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} subheading={data.subheading} action={<ViewAll to="/coaches" />} />
      <Grid container spacing={2.5}>
        {coaches.map((c, i) => (
          <Grid key={c.id} size={{ xs: 12, sm: 6, md: colSize(Math.max(coaches.length, 3)) }}>
            <Reveal delay={i * 80} sx={{ height: '100%' }}>
              <CoachCard coach={c} />
            </Reveal>
          </Grid>
        ))}
      </Grid>
    </SectionShell>
  )
}

export function ProgramsSection({ data, tone }) {
  const programs = data.programs || []
  if (!programs.length) return null
  return (
    <SectionShell tone={tone}>
      <SectionHeading heading={data.heading} subheading={data.subheading} action={<ViewAll to="/programs" />} />
      <Grid container spacing={2.5}>
        {programs.map((p, i) => (
          <Grid key={p.id} size={{ xs: 12, sm: 6, md: colSize(Math.max(programs.length, 3)) }}>
            <Reveal delay={i * 80} sx={{ height: '100%' }}>
              <ProgramCard program={p} />
            </Reveal>
          </Grid>
        ))}
      </Grid>
    </SectionShell>
  )
}
