import { Box, Button, Chip, Container, Grid2 as Grid, Link, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded'
import MarkdownView from '../../components/display/MarkdownView'
import { flipInRtl } from '../../components/rtl'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import { useBootstrap } from '../../app/BootstrapProvider'
import { ProgramCard } from './components/Cards'
import { isNotFound, useSiteQuery } from './lib/api'
import { useHeaderOverlay } from './lib/chrome'
import useSeo from './lib/useSeo'
import { BrandBackdrop, DAY_ORDER, DarkZone, Eyebrow, INK, Monogram, Reveal, SectionHeading, SectionShell, SiteError, SiteNotFound, SocialIcons } from './lib/ui'
import { proseSx } from './sections/BasicSections'
import './i18n'

function ProfileSkeleton() {
  useHeaderOverlay(true)
  return (
    <DarkZone>
      <Box sx={{ position: 'relative', pt: { xs: 14, md: 18 }, pb: 10, overflow: 'hidden' }}>
        <BrandBackdrop intensity={0.6} />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Grid container spacing={6} alignItems="center">
            <Grid size={{ xs: 12, md: 7 }}>
              <Skeleton variant="text" sx={{ fontSize: '5rem', width: '80%' }} />
              <Skeleton variant="text" sx={{ fontSize: '1.5rem', width: '50%' }} />
              <Skeleton variant="rounded" width={180} height={52} sx={{ mt: 4 }} />
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Skeleton variant="rounded" sx={{ aspectRatio: '4 / 5', height: 'auto', borderRadius: 6 }} />
            </Grid>
          </Grid>
        </Container>
      </Box>
    </DarkZone>
  )
}

function Fact({ label, value }) {
  const theme = useTheme()
  return (
    <Box>
      <Typography sx={{ fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: { xs: '2.25rem', md: '2.75rem' }, lineHeight: 1, color: theme.fc.brand.primary }}>{value}</Typography>
      <Typography variant="eyebrow" component="p" sx={{ mt: 0.75, color: alpha('#fff', 0.6) }}>
        {label}
      </Typography>
    </Box>
  )
}

/** `/coaches/:slug` — public coach profile. */
export default function CoachProfilePage() {
  const { slug } = useParams()
  const theme = useTheme()
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth()
  const { data: boot } = useBootstrap()
  const query = useSiteQuery(['coach', slug], (a) => a.coach(slug))
  const coach = query.data
  useSeo(coach?.seo, { fallbackTitle: coach?.name })
  useHeaderOverlay(Boolean(coach))

  if (isNotFound(query.error)) return <SiteNotFound title={t('site.coaches.notFound')} />
  if (query.isLoading) return <ProfileSkeleton />
  if (query.isError || !coach) return <SiteError onRetry={query.refetch} />

  const booking = coach.booking || {}
  const schedule = Object.fromEntries((booking.schedule || []).map((d) => [d.day, d.slots]))
  const bookTo = isAuthenticated ? landingPathFor(user) : boot?.registration_enabled ? '/register' : '/login'
  const firstName = coach.first_name || coach.name
  const hasSocial = coach.social_links && Object.keys(coach.social_links).length > 0

  return (
    <>
      <DarkZone>
        <Box component="header" sx={{ position: 'relative', color: '#fff', overflow: 'hidden', pt: { xs: 13, md: 17 }, pb: { xs: 7, md: 10 } }}>
          <BrandBackdrop intensity={0.75} />
          <Container maxWidth="lg" sx={{ position: 'relative' }}>
            <Button component={RouterLink} to="/coaches" color="inherit" size="small" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />} sx={{ mb: 3, color: alpha('#fff', 0.7) }}>
              {t('site.coaches.title')}
            </Button>
            <Grid container spacing={{ xs: 5, md: 8 }} alignItems="center">
              <Grid size={{ xs: 12, md: 7 }} order={{ xs: 2, md: 1 }}>
                <Reveal>
                  {coach.specialization && <Eyebrow>{coach.specialization}</Eyebrow>}
                  <Typography variant="display1" component="h1" sx={{ mt: 2, fontSize: { xs: '3.25rem', md: '5.5rem' } }}>
                    {coach.name}
                  </Typography>
                  {coach.headline && <Typography sx={{ mt: 2.5, fontSize: { xs: '1.125rem', md: '1.375rem' }, color: alpha('#fff', 0.8), maxWidth: 560 }}>{coach.headline}</Typography>}
                  <Stack direction="row" spacing={{ xs: 4, md: 6 }} sx={{ mt: 4 }} flexWrap="wrap" useFlexGap>
                    {coach.years_experience ? <Fact value={`${coach.years_experience}+`} label={t('site.coaches.yearsLabel')} /> : null}
                    {coach.certifications?.length ? <Fact value={coach.certifications.length} label={t('site.coaches.certifications')} /> : null}
                    {booking.weekly_hours ? <Fact value={booking.weekly_hours} label={t('site.coaches.hoursLabel')} /> : null}
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 5 }} alignItems={{ sm: 'center' }}>
                    <Button size="large" variant="contained" component={RouterLink} to={bookTo} endIcon={<ArrowForwardRoundedIcon sx={flipInRtl} />} sx={{ minHeight: 56, px: 4, boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.5) }}>
                      {t('site.coaches.book')}
                    </Button>
                    <Chip
                      label={coach.accepts_new_clients ? t('site.coaches.accepting') : t('site.coaches.full')}
                      sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, bgcolor: alpha('#fff', 0.08), color: '#fff', fontWeight: 600, '&::before': { content: '""', width: 8, height: 8, borderRadius: '50%', bgcolor: coach.accepts_new_clients ? theme.fc.brand.primary : theme.palette.warning.main, marginInlineStart: 1.25 } }}
                    />
                  </Stack>
                  {hasSocial && <SocialIcons links={coach.social_links} sx={{ mt: 4 }} />}
                </Reveal>
              </Grid>
              <Grid size={{ xs: 12, md: 5 }} order={{ xs: 1, md: 2 }}>
                <Reveal delay={120}>
                  <Box sx={{ position: 'relative', aspectRatio: '4 / 5', maxWidth: { xs: 360, md: 'none' }, mx: { xs: 'auto', md: 0 }, borderRadius: '32px', overflow: 'hidden', boxShadow: `0 40px 100px -30px ${alpha(theme.fc.brand.secondary, 0.6)}`, border: `1px solid ${alpha('#fff', 0.1)}` }}>
                    {coach.photo_url ? <Box component="img" src={coach.photo_url} alt={coach.name} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Monogram name={coach.name} sx={{ fontSize: '7rem' }} />}
                    <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, transparent 60%, ${alpha(INK, 0.6)} 100%)` }} />
                  </Box>
                </Reveal>
              </Grid>
            </Grid>
          </Container>
        </Box>
      </DarkZone>

      <SectionShell>
        <Grid container spacing={{ xs: 5, md: 8 }}>
          <Grid size={{ xs: 12, md: 7 }}>
            {coach.bio && (
              <Reveal>
                <Eyebrow>{t('site.coaches.about')}</Eyebrow>
                <Box sx={{ ...proseSx(theme), mt: 2, color: 'text.secondary' }}>
                  <MarkdownView source={coach.bio} />
                </Box>
              </Reveal>
            )}
            {coach.certifications?.length > 0 && (
              <Reveal sx={{ mt: coach.bio ? 6 : 0 }}>
                <Eyebrow>{t('site.coaches.certifications')}</Eyebrow>
                <Grid container spacing={1.5} sx={{ mt: 1 }}>
                  {coach.certifications.map((c, i) => (
                    <Grid key={i} size={{ xs: 12, sm: 6 }}>
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 2, height: '100%', borderRadius: 4, border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
                        <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 3, display: 'grid', placeItems: 'center', background: theme.fc.gradients.primary, color: theme.fc.brand.primaryContrast }}>
                          <WorkspacePremiumRoundedIcon />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }}>{c.name}</Typography>
                          {(c.issuer || c.year) && (
                            <Typography variant="body2" color="text.secondary">
                              {[c.issuer, c.year].filter(Boolean).join(' · ')}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
              </Reveal>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={3} sx={{ position: { md: 'sticky' }, top: { md: 100 } }}>
              <Box sx={{ p: 3, borderRadius: '24px', border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <EventAvailableRoundedIcon sx={{ color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }} /> {t('site.coaches.availability')}
                  </Typography>
                  {booking.weekly_hours ? (
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      {t('site.coaches.hoursWeek', { count: booking.weekly_hours })}
                    </Typography>
                  ) : null}
                </Stack>
                {booking.schedule?.length ? (
                  <Stack spacing={1}>
                    {DAY_ORDER.map((d) => {
                      const slots = schedule[d]
                      return (
                        <Stack key={d} direction="row" alignItems="center" spacing={1.5} sx={{ opacity: slots ? 1 : 0.45 }}>
                          <Typography variant="body2" sx={{ width: 44, fontWeight: 700 }}>
                            {t(`site.daysShort.${d}`)}
                          </Typography>
                          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ flex: 1 }}>
                            {slots ? (
                              slots.map((s, i) => <Chip key={i} size="small" label={`${s.from}–${s.to}`} dir="ltr" sx={{ fontVariantNumeric: 'tabular-nums', bgcolor: alpha(theme.fc.brand.primary, 0.14), fontWeight: 600 }} />)
                            ) : (
                              <Typography variant="body2" color="text.secondary">
                                —
                              </Typography>
                            )}
                          </Stack>
                        </Stack>
                      )
                    })}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    {t('site.coaches.noSchedule')}
                  </Typography>
                )}
              </Box>
              {coach.contact && (coach.contact.email || coach.contact.phone) && (
                <Box sx={{ p: 3, borderRadius: '24px', border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
                    {t('site.coaches.contact')}
                  </Typography>
                  <Stack spacing={1.25}>
                    {coach.contact.email && (
                      <Link href={`mailto:${coach.contact.email}`} color="inherit" underline="hover" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <MailOutlineRoundedIcon fontSize="small" /> {coach.contact.email}
                      </Link>
                    )}
                    {coach.contact.phone && (
                      <Link href={`tel:${coach.contact.phone.replace(/\s+/g, '')}`} color="inherit" underline="hover" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PhoneRoundedIcon fontSize="small" /> <span dir="ltr">{coach.contact.phone}</span>
                      </Link>
                    )}
                  </Stack>
                </Box>
              )}
              <DarkZone>
                <Box sx={{ position: 'relative', p: 3.5, borderRadius: '24px', overflow: 'hidden', color: '#fff', bgcolor: INK }}>
                  <BrandBackdrop intensity={0.6} />
                  <Box sx={{ position: 'relative' }}>
                    <Typography variant="display3" component="h2">
                      {t('site.coaches.bookTitle', { name: firstName })}
                    </Typography>
                    <Typography sx={{ mt: 1.5, color: alpha('#fff', 0.75) }}>{isAuthenticated ? t('site.coaches.bookMember') : t('site.coaches.bookText')}</Typography>
                    <Button fullWidth size="large" variant="contained" component={RouterLink} to={bookTo} sx={{ mt: 3, minHeight: 52 }}>
                      {isAuthenticated ? t('site.nav.openApp') : t('site.coaches.book')}
                    </Button>
                  </Box>
                </Box>
              </DarkZone>
            </Stack>
          </Grid>
        </Grid>
      </SectionShell>

      {coach.programs?.length > 0 && (
        <SectionShell tone="sunken">
          <SectionHeading heading={t('site.coaches.programs', { name: firstName })} />
          <Grid container spacing={2.5}>
            {coach.programs.map((p) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <ProgramCard program={p} />
              </Grid>
            ))}
          </Grid>
        </SectionShell>
      )}
    </>
  )
}
