import { useState } from 'react'
import { Box, FormHelperText, Tab, Tabs, TextField, Typography } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import MarkdownView from '../display/MarkdownView'
import { useFieldControl, useRules } from './shared'

/**
 * Safe rich text: a markdown textarea with Write/Preview tabs. Stores plain markdown (no raw HTML).
 * Render stored content with `<MarkdownView source={...} />`.
 * @param {{ name: string, control?: object, label?: React.ReactNode, rows?: number, required?: boolean, rules?: object, helperText?: React.ReactNode, dir?: 'ltr'|'rtl' }} props
 */
export default function FormRichText({ name, control, label, rows = 8, required, rules, helperText, dir }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const [tab, setTab] = useState(0)
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
            {label && (
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {label}
                {required && ' *'}
              </Typography>
            )}
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 32, '& .MuiTab-root': { minHeight: 32, py: 0.5, fontSize: '0.75rem' } }}>
              <Tab label={t('common.write')} />
              <Tab label={t('common.preview')} />
            </Tabs>
          </Box>
          {tab === 0 ? (
            <TextField
              {...field}
              inputRef={field.ref}
              value={field.value ?? ''}
              multiline
              minRows={rows}
              error={Boolean(fieldState.error)}
              placeholder={t('form.markdownHint')}
              slotProps={{ htmlInput: { dir, style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 13 } } }}
            />
          ) : (
            <Box sx={{ minHeight: rows * 22 + 34, p: 2, borderRadius: 2.5, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }} dir={dir}>
              {field.value ? <MarkdownView source={field.value} /> : <Typography variant="body2" color="text.secondary">{t('form.previewEmpty')}</Typography>}
            </Box>
          )}
          <FormHelperText error={Boolean(fieldState.error)}>{fieldState.error?.message || helperText || t('form.markdownSupported')}</FormHelperText>
        </Box>
      )}
    />
  )
}
