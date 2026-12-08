import { useState } from 'react'
import { Alert, Avatar, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, Skeleton, Stack, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import MarkdownView from '../../components/display/MarkdownView'
import { flipInRtl } from '../../components/rtl'
import { landingPathFor, useAuth } from '../../app/AuthProvider'
import { useBootstrap } from '../../app/BootstrapProvider'
import { useToast } from '../../app/ToastProvider'
import { formatDate } from '../../utils/format'
import { usePriceLabel } from './components/Cards'
import { isNotFound, purchaseProgram, useSiteQuery } from './lib/api'
import { useHeaderOverlay } from './lib/chrome'
import useSeo from './lib/useSeo'
import { BrandBackdrop, DarkZone, Eyebrow, INK, Monogram, Reveal, SectionShell, SiteError, SiteNotFound, Stars } from './lib/ui'
import { proseSx } from './sections/BasicSections'
import './i18n'

function DetailSkeleton() {
  useHeaderOverlay(true)
  return (
    <DarkZone>
      <Box sx={{ position: 'relative', pt: { xs: 14, md: 18 }, pb: 10, overflow: 'hidden' }}>
        <BrandBackdrop intensity={0.6} />
        <Container maxWidth="lg" sx={{ position: 'relative' }}>
          <Skeleton variant="text" sx={{ fontSize: '4.5rem', width: '70%' }} />
          <Skeleton variant="text" sx={{ fontSize: '1.25rem', width: '40%' }} />
          <Skeleton variant="rounded" height={320} sx={{ mt: 4, borderRadius: 6 }} />
        </Container>
      </Box>
    </DarkZone>
  )
}

/** "Get program" flow: guests → register/login, players → purchase (free / gateway checkout / manual instructions). */
function GetProgram({ program }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const { user, isAuthenticated, portals = [] } = useAuth()
  const { data: boot } = useBootstrap()
  const [manual, setManual] = useState(null)
  const [granted, setGranted] = useState(false)
  const isPlayer = portals.includes('player')
  const mutation = useMutation({
    mutationFn: () => purchaseProgram(program.id),
    onSuccess: (res) => {
      const pay = res?.payment || {}
      if (pay.mode === 'free' || res?.purchase?.status === 'paid') setGranted(true)
      else if (pay.mode === 'gateway' && pay.checkout_url) {
        toast.info(t('site.programs.redirecting'))
        window.location.assign(pay.checkout_url)
      } else if (pay.mode === 'manual') setManual(pay)
      else toast.info(t('site.programs.pending'))
    },
    onError: (e) => toast.error(e),
  })

  const label = program.is_free ? t('site.programs.getFree') : t('site.programs.get')
  const onClick = () => {
    if (!isAuthenticated) {
      navigate(boot?.registration_enabled ? '/register' : '/login', { state: { from: location.pathname } })
      return
    }
    if (isPlayer) mutation.mutate()
  }

  if (granted) {
    return (
      <Alert severity="success" icon={<CheckRoundedIcon />} action={<Button color="inherit" size="small" component={RouterLink} to="/player">{t('site.programs.openApp')}</Button>}>
        {t('site.programs.granted')}
      </Alert>
    )
  }
  return (
    <>
      <Button fullWidth size="large" variant="contained" onClick={onClick} disabled={mutation.isPending || (isAuthenticated && !isPlayer)} sx={{ minHeight: 56, fontSize: '1rem', boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.45) }}>
        {isAuthenticated ? label : t('site.programs.signIn')}
      </Button>
      {isAuthenticated && !isPlayer && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t('site.programs.memberOnly')}{' '}
          <Box component={RouterLink} to={landingPathFor(user)} sx={{ color: 'inherit', fontWeight: 600 }}>
            {t('site.programs.openApp')}
          </Box>
        </Typography>
      )}
      <Dialog open={Boolean(manual)} onClose={() => setManual(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{t('site.programs.manualTitle')}</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">{t('site.programs.manualText')}</Typography>
          {manual?.reference && (
            <Box sx={{ mt: 2.5, p: 2, borderRadius: 3, bgcolor: alpha(theme.fc.brand.primary, 0.12), textAlign: 'center' }}>
              <Typography variant="eyebrow" color="text.secondary">
                {t('site.programs.reference')}
              </Typography>
              <Typography sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1.375rem', mt: 0.5 }} dir="ltr">
                {manual.reference}
              </Typography>
            </Box>
          )}
          {manual?.instructions && (
            <Box sx={{ mt: 2.5 }}>
              <MarkdownView source={String(manual.instructions)} />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setManual(null)}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

/** `/programs/:slug` — marketplace program detail. */
export default function ProgramDetailPage() {
  const { slug } = useParams()
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const price = usePriceLabel()
  const query = useSiteQuery(['program', slug], (a) => a.program(slug))
  const p = query.data
  useSeo(p?.seo, { fallbackTitle: p?.title })
  useHeaderOverlay(Boolean(p))

  if (isNotFound(query.error)) return <SiteNotFound title={t('site.programs.notFound')} />
  if (query.isLoading) return <DetailSkeleton />
  if (query.isError || !p) return <SiteError onRetry={query.refetch} />

  const features = Array.isArray(p.included_features) ? p.included_features : []
  const reviews = p.reviews || []

  return (
    <>
      <DarkZone>
        <Box component="header" sx={{ position: 'relative', color: '#fff', overflow: 'hidden', pt: { xs: 13, md: 17 }, pb: { xs: 7, md: 10 } }}>
          {p.cover_url ? (
            <Box aria-hidden sx={{ position: 'absolute', inset: 0 }}>
              <Box component="img" src={p.cover_url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${alpha(INK, 0.7)} 0%, ${alpha(INK, 0.85)} 60%, ${INK} 100%)` }} />
            </Box>
          ) : (
            <BrandBackdrop intensity={0.8} />
          )}
          <Container maxWidth="lg" sx={{ position: 'relative' }}>
            <Button component={RouterLink} to="/programs" color="inherit" size="small" startIcon={<ArrowBackRoundedIcon sx={flipInRtl} />} sx={{ mb: 3, color: alpha('#fff', 0.7) }}>
              {t('site.programs.title')}
            </Button>
            <Reveal>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {p.difficulty && <Chip label={t(`site.programs.levels.${p.difficulty}`, { defaultValue: p.difficulty })} sx={{ bgcolor: alpha('#fff', 0.1), color: '#fff', fontWeight: 600 }} />}
                {p.duration_weeks ? <Chip label={t('site.programs.weeks', { count: p.duration_weeks })} sx={{ bgcolor: alpha('#fff', 0.1), color: '#fff', fontWeight: 600 }} /> : null}
              </Stack>
              <Typography variant="display1" component="h1" sx={{ mt: 2.5, maxWidth: 900 }}>
                {p.title}
              </Typography>
              <Stack direction="row" spacing={3} alignItems="center" sx={{ mt: 3 }} flexWrap="wrap" useFlexGap>
                {p.coach && (
                  <Stack direction="row" spacing={1.25} alignItems="center" component={RouterLink} to={`/coaches/${p.coach.slug}`} sx={{ color: 'inherit', textDecoration: 'none' }}>
                    <Avatar src={p.coach.photo_url || undefined} alt="" sx={{ width: 36, height: 36 }}>
                      {p.coach.name?.[0]}
                    </Avatar>
                    <Typography sx={{ fontWeight: 600 }}>{t('site.programs.by', { name: p.coach.name })}</Typography>
                  </Stack>
                )}
                {p.rating_count > 0 && (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Stars value={p.rating_avg} />
                    <Typography variant="body2" sx={{ color: alpha('#fff', 0.7) }}>
                      {p.rating_avg} · {t('site.programs.reviews', { count: p.rating_count })}
                    </Typography>
                  </Stack>
                )}
                {p.sales_count > 0 && (
                  <Typography variant="body2" sx={{ color: alpha('#fff', 0.7) }}>
                    {t('site.programs.sales', { count: p.sales_count })}
                  </Typography>
                )}
              </Stack>
            </Reveal>
          </Container>
        </Box>
      </DarkZone>

      <SectionShell>
        <Grid container spacing={{ xs: 5, md: 8 }}>
          <Grid size={{ xs: 12, md: 7 }} order={{ xs: 2, md: 1 }}>
            {p.description && (
              <Box sx={{ ...proseSx(theme), color: 'text.secondary' }}>
                <MarkdownView source={p.description} />
              </Box>
            )}
            {p.target_audience && (
              <Box sx={{ mt: 6 }}>
                <Eyebrow>{t('site.programs.audience')}</Eyebrow>
                <Typography sx={{ mt: 1.5, fontSize: '1.125rem', lineHeight: 1.7 }}>{p.target_audience}</Typography>
              </Box>
            )}
            <Box sx={{ mt: 7 }}>
              <Typography variant="display3" component="h2" sx={{ mb: 3 }}>
                {t('site.programs.reviewsTitle')}
              </Typography>
              {!reviews.length ? (
                <Typography color="text.secondary">{t('site.programs.noReviews')}</Typography>
              ) : (
                <Stack spacing={2}>
                  {reviews.map((r) => (
                    <Box key={r.id} sx={{ p: 3, borderRadius: 4, border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
                        <Stars value={r.rating} />
                        <Typography variant="caption" color="text.secondary">
                          {r.created_at ? formatDate(r.created_at, { locale: i18n.language }) : ''}
                        </Typography>
                      </Stack>
                      {r.title && <Typography sx={{ mt: 1.5, fontWeight: 700 }}>{r.title}</Typography>}
                      {r.body && (
                        <Typography color="text.secondary" sx={{ mt: 0.75 }}>
                          {r.body}
                        </Typography>
                      )}
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {r.reviewer}
                        </Typography>
                        {r.verified_purchase && <Chip size="small" icon={<VerifiedRoundedIcon />} label={t('site.programs.verified')} color="success" variant="outlined" />}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }} order={{ xs: 1, md: 2 }}>
            <Box sx={{ position: { md: 'sticky' }, top: { md: 100 }, borderRadius: '28px', overflow: 'hidden', border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
              <Box sx={{ position: 'relative', aspectRatio: '16 / 10', bgcolor: INK }}>
                {p.cover_url ? <Box component="img" src={p.cover_url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Monogram name={p.title} />}
              </Box>
              <Box sx={{ p: { xs: 3, md: 3.5 } }}>
                <Typography sx={{ fontFamily: theme.fc.displayFont, fontWeight: 800, fontSize: '3rem', lineHeight: 1 }}>{price(p.price, p.currency, p.is_free)}</Typography>
                <Box sx={{ mt: 3 }}>
                  <GetProgram program={p} />
                </Box>
                {features.length > 0 && (
                  <>
                    <Typography variant="eyebrow" color="text.secondary" component="h2" sx={{ display: 'block', mt: 4, mb: 1.5 }}>
                      {t('site.programs.included')}
                    </Typography>
                    <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                      {features.map((f, i) => (
                        <Stack key={i} component="li" direction="row" spacing={1.25} alignItems="flex-start">
                          <CheckRoundedIcon fontSize="small" sx={{ mt: '2px', color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }} />
                          <Typography variant="body2">{f}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </>
                )}
              </Box>
            </Box>
          </Grid>
        </Grid>
      </SectionShell>
    </>
  )
}
