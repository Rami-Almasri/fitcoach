import { useState } from 'react'
import { Box, Grid2 as Grid, Stack, Tab, Tabs, Typography } from '@mui/material'
import { useFormContext } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FormNumberField, FormRepeater, FormRichText, FormSelect, FormSwitch, FormTextField, FormTranslatableField } from '../../../components/form'
import { FEATURE_ICON_NAMES, featureIcon } from '../../public/components/featureIcons'
import { faqCategoriesApi } from '../api'
import MediaField from './MediaField'
import { emptyItem } from './sectionSchema'

/** Markdown in EN/AR tabs (each a write/preview markdown editor). */
function TranslatableMarkdown({ name, label, required }) {
  const { t } = useTranslation()
  const [tab, setTab] = useState(0)
  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {label}
          {required && ' *'}
        </Typography>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 32, '& .MuiTab-root': { minHeight: 32, py: 0.5, fontSize: '0.75rem' } }} aria-label={t('form.translations')}>
          <Tab label="EN" />
          <Tab label="AR" />
        </Tabs>
      </Stack>
      <Box hidden={tab !== 0}>
        <FormRichText name={`${name}.en`} rows={10} required={required} dir="ltr" />
      </Box>
      <Box hidden={tab !== 1}>
        <FormRichText name={`${name}.ar`} rows={10} dir="rtl" />
      </Box>
    </Box>
  )
}

const urlField = (t) => ({ inputProps: { dir: 'ltr' }, placeholder: '/register · https://… · #section' })

function useFaqCategoryOptions(enabled) {
  const q = useQuery({ queryKey: ['admin', 'cms', 'faq-categories', 'options'], queryFn: () => faqCategoriesApi.list({ per_page: 100 }), enabled, staleTime: 60000 })
  return (q.data?.data || []).map((c) => ({ value: c.id, label: c.name }))
}

/** One schema field. `resolved` = public-resolved data of the same object (media preview urls). */
function Field({ field, name, resolved }) {
  const { t } = useTranslation()
  const { control } = useFormContext()
  const label = t(`cms.sections.fields.${field.name}`, { defaultValue: field.name.replace(/_/g, ' ') })
  const faqOptions = useFaqCategoryOptions(field.type === 'ref' && field.references === 'FaqCategory')
  const required = Boolean(field.required)
  const long = (field.max || 0) > 300

  switch (field.type) {
    case 'text':
      return <FormTranslatableField name={name} control={control} label={label} requiredLocales={required ? ['en'] : []} multiline={long} rows={3} inputProps={{ maxLength: field.max }} />
    case 'markdown':
      return <TranslatableMarkdown name={name} label={label} required={required} />
    case 'media': {
      const base = field.name.replace(/_id$/, '')
      return <MediaField name={name} control={control} label={label} required={required} previewUrl={resolved?.[`${base}_thumbnail_url`] || resolved?.[`${base}_url`]} accept={field.name === 'background_media_id' || name.endsWith('.media_id') ? 'image/*,video/mp4,video/webm' : 'image/*'} aspect={field.name.includes('avatar') ? '1 / 1' : '16 / 9'} />
    }
    case 'url':
    case 'video_url':
      return <FormTextField name={name} control={control} label={label} required={required} {...urlField(t)} placeholder={field.type === 'video_url' ? 'https://youtube.com/watch?v=…' : urlField(t).placeholder} />
    case 'number':
      return <FormNumberField name={name} control={control} label={label} required={required} min={field.min} max={field.max} step={field.max === 1 ? 0.05 : 'any'} />
    case 'integer':
      if (field.name === 'rating') {
        return <FormSelect name={name} control={control} label={label} allowEmpty options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: '★'.repeat(n) }))} />
      }
      return <FormNumberField name={name} control={control} label={label} required={required} min={field.min} max={field.max} step={1} />
    case 'boolean':
      return <FormSwitch name={name} control={control} label={label} />
    case 'enum':
      return <FormSelect name={name} control={control} label={label} required={required} allowEmpty={!required && field.default === undefined} options={(field.values || []).map((v) => ({ value: v, label: t(`cms.sections.values.${v}`, { defaultValue: v }) }))} />
    case 'ids':
      return <FormTextField name={name} control={control} label={label} helperText={`${t('cms.sections.ids')}${field.required_if ? ` · ${t('cms.sections.selectedOnly')}` : ''}`} inputProps={{ dir: 'ltr' }} placeholder="1, 2, 3" />
    case 'ref':
      return faqOptions.length ? (
        <FormSelect name={name} control={control} label={label} allowEmpty emptyLabel={t('cms.common.none')} options={faqOptions} />
      ) : (
        <FormNumberField name={name} control={control} label={label} step={1} min={1} />
      )
    case 'list':
      return (
        <FormRepeater
          name={name}
          control={control}
          label={label}
          min={field.min || 0}
          max={field.max || Infinity}
          addLabel={t('cms.sections.addItem')}
          defaultItem={emptyItem(field.item_fields)}
          renderItem={({ index, name: itemName }) => <FieldGrid fields={field.item_fields} prefix={itemName} resolved={Array.isArray(resolved?.[field.name]) ? resolved[field.name][index] : null} dense />}
        />
      )
    case 'string':
    default:
      if (field.name === 'icon') {
        return (
          <FormSelect
            name={name}
            control={control}
            label={label}
            allowEmpty
            options={FEATURE_ICON_NAMES.map((n) => {
              const Icon = featureIcon(n)
              return { value: n, label: (<Stack direction="row" spacing={1} alignItems="center"><Icon fontSize="small" /><span>{n}</span></Stack>) }
            })}
          />
        )
      }
      return <FormTextField name={name} control={control} label={label} required={required} inputProps={{ maxLength: field.max }} />
  }
}

const FULL = new Set(['text', 'markdown', 'list', 'media'])

/** Responsive grid of schema fields under `prefix` (e.g. `sections.2.data`). */
export function FieldGrid({ fields = [], prefix, resolved, dense = false }) {
  return (
    <Grid container spacing={dense ? 1.5 : 2}>
      {fields.map((f) => {
        const full = FULL.has(f.type) || (f.type === 'string' && (f.max || 0) > 100)
        return (
          <Grid key={f.name} size={{ xs: 12, md: full ? 12 : 6 }}>
            <Field field={f} name={`${prefix}.${f.name}`} resolved={resolved} />
          </Grid>
        )
      })}
    </Grid>
  )
}
