import { Box, Grid2 as Grid } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import CmsPage from './CmsPage'
import { ContactForm, ContactInfo } from './components/Contact'
import { useNavigation } from './lib/api'
import useSeo from './lib/useSeo'
import { PageBand, Reveal, SectionShell } from './lib/ui'
import './i18n'

/** Built-in contact page used when the gym has no CMS `contact` page. */
function BuiltInContact() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { data: nav } = useNavigation()
  useSeo(null, { fallbackTitle: `${t('site.contact.title')}${nav?.site?.site_name ? ` | ${nav.site.site_name}` : ''}`, fallbackDescription: t('site.contact.subtitle') })
  return (
    <>
      <PageBand eyebrow={t('site.contact.eyebrow')} title={t('site.contact.title')} subtitle={t('site.contact.subtitle')} />
      <SectionShell>
        <Grid container spacing={{ xs: 5, md: 8 }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <ContactInfo contact={nav?.contact || {}} social={nav?.social_links} />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Reveal>
              <Box sx={{ p: { xs: 2.5, sm: 4, md: 5 }, borderRadius: '28px', border: `1px solid ${theme.fc.border}`, bgcolor: 'background.paper' }}>
                <ContactForm />
              </Box>
            </Reveal>
          </Grid>
        </Grid>
      </SectionShell>
    </>
  )
}

/** `/contact` — the CMS `contact` page when it exists, otherwise a built-in contact page. */
export default function ContactPage() {
  return <CmsPage slug="contact" notFound={<BuiltInContact />} />
}
