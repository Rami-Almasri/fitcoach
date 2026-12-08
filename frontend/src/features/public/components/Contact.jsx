import { Box, Button, Grid2 as Grid, Link, Stack, Typography, alpha, useTheme } from '@mui/material'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import { FormTextField, useServerErrors } from '../../../components/form'
import { useSiteApi } from '../lib/api'
import { BusinessHours, SocialIcons, socialHref } from '../lib/ui'

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '', website: '' }

/** Public contact form → `POST /public/contact` (honeypot field `website`, 422 mapping, success state). */
export function ContactForm() {
  const theme = useTheme()
  const { t } = useTranslation()
  const site = useSiteApi()
  const { control, handleSubmit, setError, reset, register } = useForm({ defaultValues: EMPTY, mode: 'onTouched' })
  const onServerError = useServerErrors(setError)
  const mutation = useMutation({ mutationFn: (v) => site.contact(v), onError: onServerError })

  if (mutation.isSuccess) {
    return (
      <Box role="status" sx={{ textAlign: 'center', py: { xs: 6, md: 8 }, px: 3 }}>
        <Box sx={{ width: 72, height: 72, mx: 'auto', borderRadius: '50%', display: 'grid', placeItems: 'center', background: theme.fc.gradients.primary, color: theme.fc.brand.primaryContrast, boxShadow: theme.fc.glow(theme.fc.brand.primary, 0.5) }}>
          <CheckRoundedIcon sx={{ fontSize: 36 }} />
        </Box>
        <Typography variant="display3" component="h3" sx={{ mt: 3 }}>
          {t('site.contact.successTitle')}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 380, mx: 'auto' }}>
          {t('site.contact.successText')}
        </Typography>
        <Button
          sx={{ mt: 3 }}
          variant="outlined"
          color="inherit"
          onClick={() => {
            reset(EMPTY)
            mutation.reset()
          }}
        >
          {t('site.contact.another')}
        </Button>
      </Box>
    )
  }

  const req = { required: t('site.contact.required') }
  return (
    <Box component="form" noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))} aria-label={t('site.contact.title')}>
      {/* Honeypot: invisible to people, tempting to bots. */}
      <Box aria-hidden sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', insetInlineStart: -10000 }}>
        <label htmlFor="contact-website">{t('site.contact.honeypot')}</label>
        <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </Box>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField name="name" control={control} label={t('site.contact.name')} required autoComplete="name" rules={{ ...req, minLength: { value: 2, message: t('site.contact.minName') } }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField
            name="email"
            control={control}
            type="email"
            label={t('site.contact.email')}
            required
            autoComplete="email"
            rules={{ ...req, pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('site.contact.invalidEmail') } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField name="phone" control={control} type="tel" label={t('site.contact.phone')} autoComplete="tel" rules={{ pattern: { value: /^[0-9+() .-]{5,40}$/, message: t('site.contact.invalidPhone') } }} inputProps={{ dir: 'ltr' }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField name="subject" control={control} label={t('site.contact.subject')} inputProps={{ maxLength: 200 }} />
        </Grid>
        <Grid size={12}>
          <FormTextField name="message" control={control} label={t('site.contact.message')} required multiline minRows={5} rules={{ ...req, minLength: { value: 10, message: t('site.contact.minMessage') } }} inputProps={{ maxLength: 5000 }} />
        </Grid>
      </Grid>
      <Button type="submit" size="large" variant="contained" disabled={mutation.isPending} endIcon={<SendRoundedIcon sx={{ '[dir="rtl"] &': { transform: 'scaleX(-1)' } }} />} sx={{ mt: 3, minWidth: 200 }}>
        {t('site.contact.send')}
      </Button>
    </Box>
  )
}

function InfoRow({ icon, label, children }) {
  const theme = useTheme()
  return (
    <Stack direction="row" spacing={2} alignItems="flex-start">
      <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: alpha(theme.fc.brand.primary, 0.14), color: theme.palette.mode === 'dark' ? theme.fc.brand.primary : 'primary.main' }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="eyebrow" color="text.secondary" component="p">
          {label}
        </Typography>
        <Box sx={{ mt: 0.25, fontWeight: 600, wordBreak: 'break-word' }}>{children}</Box>
      </Box>
    </Stack>
  )
}

/** Contact details, opening hours and social links (map-free). `contact` = navigation/contact section payload. */
export function ContactInfo({ contact = {}, social, showHours = true, showSocial = true }) {
  const { t } = useTranslation()
  const address = [contact.address, contact.city, contact.country].filter(Boolean).join(', ')
  const links = social || contact.social_links
  const wa = socialHref('whatsapp', links?.whatsapp)
  return (
    <Stack spacing={3}>
      {contact.email && (
        <InfoRow icon={<MailOutlineRoundedIcon />} label={t('site.contact.emailLabel')}>
          <Link href={`mailto:${contact.email}`} color="inherit" underline="hover">
            {contact.email}
          </Link>
        </InfoRow>
      )}
      {contact.phone && (
        <InfoRow icon={<PhoneRoundedIcon />} label={t('site.contact.phoneLabel')}>
          <Link href={`tel:${contact.phone.replace(/\s+/g, '')}`} color="inherit" underline="hover" dir="ltr">
            {contact.phone}
          </Link>
        </InfoRow>
      )}
      {wa && (
        <InfoRow icon={<WhatsAppIcon />} label={t('site.contact.whatsapp')}>
          <Link href={wa} target="_blank" rel="noopener noreferrer" color="inherit" underline="hover" dir="ltr">
            {links.whatsapp}
          </Link>
        </InfoRow>
      )}
      {address && (
        <InfoRow icon={<PlaceRoundedIcon />} label={t('site.contact.addressLabel')}>
          {address}
        </InfoRow>
      )}
      {showHours && contact.business_hours && Object.keys(contact.business_hours).length > 0 && (
        <Box>
          <Typography variant="eyebrow" color="text.secondary" component="h3" sx={{ display: 'block', mb: 1 }}>
            {t('site.contact.hours')}
          </Typography>
          <BusinessHours hours={contact.business_hours} />
        </Box>
      )}
      {showSocial && links && (
        <Box>
          <Typography variant="eyebrow" color="text.secondary" component="h3" sx={{ display: 'block', mb: 1.5 }}>
            {t('site.contact.follow')}
          </Typography>
          <SocialIcons links={links} />
        </Box>
      )}
    </Stack>
  )
}
