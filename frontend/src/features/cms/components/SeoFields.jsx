import { Stack, Typography } from '@mui/material'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FormSwitch, FormTextField, FormTranslatableField } from '../../../components/form'
import { cleanTr, tr } from '../api'

/** SEO form defaults from an API `seo` object. */
export const seoToForm = (seo = {}) => ({
  title: tr(typeof seo?.title === 'string' ? { en: seo.title } : seo?.title),
  description: tr(typeof seo?.description === 'string' ? { en: seo.description } : seo?.description),
  og_title: tr(typeof seo?.og_title === 'string' ? { en: seo.og_title } : seo?.og_title),
  og_description: tr(typeof seo?.og_description === 'string' ? { en: seo.og_description } : seo?.og_description),
  og_image_path: seo?.og_image_path || '',
  canonical: seo?.canonical || '',
  noindex: Boolean(seo?.noindex),
})

/** Form SEO → API payload. */
export const seoToPayload = (s = {}) => ({
  title: cleanTr(s.title),
  description: cleanTr(s.description),
  og_title: cleanTr(s.og_title),
  og_description: cleanTr(s.og_description),
  og_image_path: s.og_image_path?.trim() || null,
  canonical: s.canonical?.trim() || null,
  noindex: Boolean(s.noindex),
})

/** SEO fields (meta, social share, canonical, noindex) under `seo.*`. */
export default function SeoFields() {
  const { t } = useTranslation()
  const { control } = useFormContext()
  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {t('cms.common.seoHelp')}
      </Typography>
      <FormTranslatableField name="seo.title" control={control} label={t('cms.common.seoTitle')} requiredLocales={[]} inputProps={{ maxLength: 70 }} />
      <FormTranslatableField name="seo.description" control={control} label={t('cms.common.seoDescription')} requiredLocales={[]} multiline rows={3} inputProps={{ maxLength: 320 }} />
      <FormTranslatableField name="seo.og_title" control={control} label={t('cms.common.ogTitle')} requiredLocales={[]} inputProps={{ maxLength: 95 }} />
      <FormTranslatableField name="seo.og_description" control={control} label={t('cms.common.ogDescription')} requiredLocales={[]} multiline rows={2} inputProps={{ maxLength: 320 }} />
      <FormTextField name="seo.og_image_path" control={control} label={t('cms.common.ogImage')} inputProps={{ dir: 'ltr', maxLength: 500 }} />
      <FormTextField name="seo.canonical" control={control} label={t('cms.common.canonical')} inputProps={{ dir: 'ltr', maxLength: 500 }} placeholder="https://" />
      <FormSwitch name="seo.noindex" control={control} label={t('cms.common.noindex')} description={t('cms.common.noindexHelp')} />
    </Stack>
  )
}
