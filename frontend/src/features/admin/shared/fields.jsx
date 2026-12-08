import { useMemo } from 'react'
import { Autocomplete, Chip, TextField } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

const FALLBACK_TZ = ['UTC', 'Asia/Dubai', 'Asia/Riyadh', 'Africa/Cairo', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles']
const FALLBACK_CUR = ['USD', 'EUR', 'GBP', 'AED', 'SAR', 'EGP', 'KWD', 'QAR', 'BHD', 'OMR', 'JOD']

export function useTimezones() {
  return useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone')
    } catch {
      return FALLBACK_TZ
    }
  }, [])
}

export function useCurrencies() {
  const { i18n } = useTranslation()
  return useMemo(() => {
    let codes = FALLBACK_CUR
    try {
      codes = Intl.supportedValuesOf('currency')
    } catch {
      /* old browser */
    }
    let names = null
    try {
      names = new Intl.DisplayNames([i18n.language], { type: 'currency' })
    } catch {
      /* ignore */
    }
    return codes.map((c) => ({ value: c, label: names ? `${c} · ${names.of(c)}` : c }))
  }, [i18n.language])
}

export function countryName(code, lang) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return ''
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code)
  } catch {
    return ''
  }
}

/** RHF-bound autocomplete over a static list of strings or {value,label}. Stores the value string. */
export function FormAutocomplete({ name, control, options, label, helperText, required, freeSolo = false, size }) {
  const { t } = useTranslation()
  const norm = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <Controller
      name={name}
      control={control}
      rules={required ? { required: t('form.required') } : undefined}
      render={({ field, fieldState }) => (
        <Autocomplete
          options={norm}
          freeSolo={freeSolo}
          value={norm.find((o) => o.value === field.value) || (field.value ? { value: field.value, label: field.value } : null)}
          onChange={(_, v) => field.onChange(v ? (typeof v === 'string' ? v : v.value) : null)}
          getOptionLabel={(o) => (typeof o === 'string' ? o : o?.label || '')}
          isOptionEqualToValue={(a, b) => a.value === b.value}
          size={size}
          renderInput={(p) => <TextField {...p} label={label} required={required} error={Boolean(fieldState.error)} helperText={fieldState.error?.message || helperText} inputRef={field.ref} onBlur={field.onBlur} />}
        />
      )}
    />
  )
}

/** RHF-bound free-text tags input (array of strings). */
export function FormTagsInput({ name, control, label, helperText, max = 30 }) {
  const { t } = useTranslation()
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Autocomplete
          multiple
          freeSolo
          options={[]}
          value={field.value || []}
          onChange={(_, v) => field.onChange(Array.from(new Set(v.map((x) => String(x).trim().slice(0, 40)).filter(Boolean))).slice(0, max))}
          renderTags={(value, getTagProps) => value.map((option, index) => <Chip size="small" label={option} {...getTagProps({ index })} key={option} />)}
          renderInput={(p) => <TextField {...p} label={label} placeholder={t('admin.common.tagsPlaceholder')} error={Boolean(fieldState.error)} helperText={fieldState.error?.message || helperText} />}
        />
      )}
    />
  )
}
