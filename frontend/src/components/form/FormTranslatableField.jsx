import { useState } from 'react'
import { Box, Tab, Tabs, TextField, Typography } from '@mui/material'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import { Controller, useFormState } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../../i18n'
import { useFieldControl } from './shared'

/**
 * Translatable text field: one tab per locale, value shape `{ en: '', ar: '' }`
 * (matches spatie/laravel-translatable input). Arabic input is rendered RTL.
 *
 * @param {{ name: string, control?: object, label?: React.ReactNode, locales?: {code: string, nativeName?: string, dir?: string}[],
 *   requiredLocales?: string[] (default ['en']), multiline?: boolean, rows?: number, helperText?: React.ReactNode }} props
 */
export default function FormTranslatableField({ name, control, label, locales = SUPPORTED_LANGUAGES, requiredLocales = ['en'], multiline = false, rows = 3, helperText, ...rest }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  const [tab, setTab] = useState(0)
  const { errors } = useFormState({ control: c, name })
  const errorFor = (code) => name.split('.').reduce((o, k) => o?.[k], errors)?.[code]
  // Server errors may come as "name.en" or "name"
  const rootError = name.split('.').reduce((o, k) => o?.[k], errors)
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5, gap: 1 }}>
        {label && (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {label}
          </Typography>
        )}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 32, '& .MuiTab-root': { minHeight: 32, py: 0.5, fontSize: '0.75rem' } }} aria-label={t('form.translations')}>
          {locales.map((l) => (
            <Tab key={l.code} label={l.code.toUpperCase()} icon={errorFor(l.code) ? <ErrorOutlineRoundedIcon color="error" sx={{ fontSize: 14 }} /> : undefined} iconPosition="end" />
          ))}
        </Tabs>
      </Box>
      {locales.map((l, i) => (
        <Box key={l.code} hidden={tab !== i}>
          <Controller
            name={`${name}.${l.code}`}
            control={c}
            rules={requiredLocales.includes(l.code) ? { required: t('form.requiredIn', { locale: l.nativeName || l.code.toUpperCase() }) } : undefined}
            render={({ field, fieldState }) => (
              <TextField
                {...rest}
                {...field}
                inputRef={field.ref}
                value={field.value ?? ''}
                multiline={multiline}
                minRows={multiline ? rows : undefined}
                placeholder={l.nativeName || l.code}
                error={Boolean(fieldState.error || (i === 0 && rootError?.message))}
                helperText={fieldState.error?.message || (i === 0 && rootError?.message) || helperText}
                slotProps={{ htmlInput: { dir: l.dir || (l.code === 'ar' ? 'rtl' : 'ltr'), lang: l.code } }}
              />
            )}
          />
        </Box>
      ))}
    </Box>
  )
}
