import { useMemo, useState } from 'react'
import { Box, Button, ButtonBase, Grid2 as Grid, InputAdornment, Skeleton, Stack, TextField, Typography, alpha, useTheme } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import QuizRoundedIcon from '@mui/icons-material/QuizRounded'
import EmptyState from '../../components/feedback/EmptyState'
import FaqAccordion from './components/FaqAccordion'
import { useSiteQuery } from './lib/api'
import useSeo from './lib/useSeo'
import { PageBand, Reveal, SectionShell, SiteError } from './lib/ui'
import './i18n'

/** `/faq` — FAQs grouped by category with instant search and category jump links (FAQPage JSON-LD from the API). */
export default function FaqPage() {
  const theme = useTheme()
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const query = useSiteQuery(['faqs'], (a) => a.faqs())
  useSeo(query.data?.seo, { fallbackTitle: t('site.faq.title'), fallbackDescription: t('site.faq.subtitle') })

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (query.data?.groups || [])
      .map((g, i) => ({
        key: g.category?.slug || `g${i}`,
        name: g.category?.name || t('site.faq.general'),
        items: (g.items || []).filter((f) => !term || `${f.question} ${f.answer}`.toLowerCase().includes(term)),
      }))
      .filter((g) => g.items.length)
  }, [query.data, q, t])

  return (
    <>
      <PageBand eyebrow={t('site.faq.eyebrow')} title={t('site.faq.title')} subtitle={t('site.faq.subtitle')}>
        <TextField
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('site.faq.search')}
          inputProps={{ 'aria-label': t('site.faq.search'), type: 'search' }}
          sx={{ mt: 4, width: '100%', maxWidth: 520, '& .MuiOutlinedInput-root': { bgcolor: alpha('#fff', 0.06), backdropFilter: 'blur(8px)', borderRadius: 3, minHeight: 56 } }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }}
        />
      </PageBand>
      <SectionShell py={{ xs: 6, md: 9 }}>
        {query.isLoading ? (
          <Stack spacing={2}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="rounded" height={64} />
            ))}
          </Stack>
        ) : query.isError ? (
          <SiteError onRetry={query.refetch} />
        ) : !groups.length ? (
          <EmptyState icon={<QuizRoundedIcon />} title={q ? t('site.faq.noResults', { q }) : t('site.faq.empty')} action={q ? { label: t('site.clear'), onClick: () => setQ('') } : undefined} />
        ) : (
          <Grid container spacing={{ xs: 4, md: 8 }}>
            <Grid size={{ xs: 12, md: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
              <Stack component="nav" aria-label={t('site.faq.title')} spacing={0.5} sx={{ position: 'sticky', top: 100 }}>
                {groups.map((g) => (
                  <ButtonBase key={g.key} component="a" href={`#faq-${g.key}`} sx={{ justifyContent: 'space-between', px: 2, py: 1.25, borderRadius: 2, fontWeight: 600, color: 'text.secondary', '&:hover': { bgcolor: 'action.hover', color: 'text.primary' } }}>
                    {g.name}
                    <Typography component="span" variant="caption" sx={{ fontWeight: 700 }}>
                      {g.items.length}
                    </Typography>
                  </ButtonBase>
                ))}
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 9 }}>
              <Stack spacing={7}>
                {groups.map((g) => (
                  <Reveal key={g.key}>
                    <Box id={`faq-${g.key}`} sx={{ scrollMarginTop: 100 }}>
                      <Typography variant="display3" component="h2" sx={{ mb: 1 }}>
                        {g.name}
                      </Typography>
                      <FaqAccordion items={g.items} />
                    </Box>
                  </Reveal>
                ))}
              </Stack>
            </Grid>
          </Grid>
        )}
        <Box sx={{ mt: 10, p: { xs: 4, md: 6 }, borderRadius: '28px', textAlign: 'center', border: `1px solid ${theme.fc.border}`, background: theme.fc.gradients.hero }}>
          <Typography variant="display3" component="h2">
            {t('site.faq.still')}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {t('site.faq.stillText')}
          </Typography>
          <Button variant="contained" size="large" component={RouterLink} to="/contact" sx={{ mt: 3 }}>
            {t('site.faq.contact')}
          </Button>
        </Box>
      </SectionShell>
    </>
  )
}
