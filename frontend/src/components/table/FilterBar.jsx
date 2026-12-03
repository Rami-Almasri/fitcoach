import { useEffect, useState } from 'react'
import { Box, Button, InputAdornment, MenuItem, Stack, TextField } from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import useDebounce from '../../hooks/useDebounce'
import AsyncAutocomplete from '../inputs/AsyncAutocomplete'

const fieldSx = { minWidth: { xs: '100%', sm: 170 }, width: { xs: '100%', sm: 'auto' } }

function DateRangeFilter({ def, value, onChange }) {
  const { t } = useTranslation()
  const v = value || { from: '', to: '' }
  const pick = (k) => (d) => onChange({ ...v, [k]: d && d.isValid() ? d.format('YYYY-MM-DD') : '' })
  return (
    <Stack direction="row" spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
      <DatePicker label={`${def.label} · ${t('common.from')}`} value={v.from ? dayjs(v.from) : null} onChange={pick('from')} slotProps={{ textField: { size: 'small', sx: { width: { xs: '50%', sm: 165 } } }, field: { clearable: true } }} />
      <DatePicker label={t('common.to')} value={v.to ? dayjs(v.to) : null} minDate={v.from ? dayjs(v.from) : undefined} onChange={pick('to')} slotProps={{ textField: { size: 'small', sx: { width: { xs: '50%', sm: 165 } } }, field: { clearable: true } }} />
    </Stack>
  )
}

/**
 * Renders a filter control from a config object:
 * `{ key, type: 'select'|'multiselect'|'boolean'|'text'|'dateRange'|'asyncSelect', label, options?: [{value,label}], fetcher?, mapOption? }`
 */
export function FilterControl({ def, value, onChange }) {
  const { t } = useTranslation()
  switch (def.type) {
    case 'select':
    case 'boolean': {
      const opts = def.type === 'boolean' && !def.options ? [{ value: '1', label: t('common.yes') }, { value: '0', label: t('common.no') }] : def.options || []
      return (
        <TextField select size="small" label={def.label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} sx={fieldSx}>
          <MenuItem value="">
            <em>{t('common.all')}</em>
          </MenuItem>
          {opts.map((o) => (
            <MenuItem key={o.value} value={String(o.value)}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      )
    }
    case 'multiselect':
      return (
        <TextField
          select
          size="small"
          label={def.label}
          value={Array.isArray(value) ? value : []}
          onChange={(e) => onChange(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
          sx={fieldSx}
          slotProps={{ select: { multiple: true, renderValue: (sel) => (def.options || []).filter((o) => sel.includes(String(o.value))).map((o) => o.label).join(', ') } }}
        >
          {(def.options || []).map((o) => (
            <MenuItem key={o.value} value={String(o.value)}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      )
    case 'dateRange':
      return <DateRangeFilter def={def} value={value} onChange={onChange} />
    case 'asyncSelect':
      return (
        <AsyncAutocomplete
          size="small"
          label={def.label}
          fetcher={def.fetcher}
          mapOption={def.mapOption}
          queryKey={['filter', def.key]}
          value={value && typeof value === 'object' ? value : value ? { value, label: def.valueLabel?.(value) ?? `#${value}` } : null}
          onChange={(v) => onChange(v || '')}
          sx={{ ...fieldSx, minWidth: { xs: '100%', sm: 220 } }}
        />
      )
    case 'text':
    default:
      return <TextField size="small" label={def.label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} sx={fieldSx} />
  }
}

/** Debounced search input used by DataTable. */
export function SearchInput({ value, onChange, placeholder, sx }) {
  const { t } = useTranslation()
  const [local, setLocal] = useState(value || '')
  const debounced = useDebounce(local, 350)
  useEffect(() => {
    if (debounced !== (value || '')) onChange(debounced)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])
  useEffect(() => setLocal(value || ''), [value])
  return (
    <TextField
      size="small"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      placeholder={placeholder || t('table.searchPlaceholder')}
      inputProps={{ 'aria-label': placeholder || t('common.search') }}
      sx={{ width: { xs: '100%', sm: 280 }, ...sx }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            </InputAdornment>
          ),
          endAdornment: local ? (
            <InputAdornment position="end">
              <Box component="button" type="button" aria-label={t('common.clear')} onClick={() => setLocal('')} sx={{ border: 0, bgcolor: 'transparent', color: 'text.secondary', cursor: 'pointer', display: 'flex', p: 0.25, borderRadius: 1 }}>
                <CloseRoundedIcon fontSize="small" />
              </Box>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  )
}

/** Row of filter controls + "clear" button. */
export default function FilterBar({ filters = [], values = {}, onChange, onReset, activeCount = 0 }) {
  const { t } = useTranslation()
  if (!filters.length) return null
  return (
    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center">
      {filters.map((def) => (
        <FilterControl key={def.key} def={def} value={values[def.key]} onChange={(v) => onChange(def.key, v)} />
      ))}
      {activeCount > 0 && (
        <Button size="small" color="inherit" onClick={onReset} startIcon={<CloseRoundedIcon fontSize="small" />} sx={{ color: 'text.secondary' }}>
          {t('common.clearFilters')}
        </Button>
      )}
    </Stack>
  )
}
