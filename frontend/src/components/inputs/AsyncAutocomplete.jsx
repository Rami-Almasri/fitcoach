import { useState } from 'react'
import { Autocomplete, CircularProgress, TextField } from '@mui/material'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import useDebounce from '../../hooks/useDebounce'

const defaultMap = (row) => (row && typeof row === 'object' && 'value' in row && 'label' in row ? row : { value: row?.id, label: row?.name ?? row?.title ?? row?.label ?? String(row?.id ?? '') , raw: row })

/**
 * Unbound debounced server-search autocomplete. Never loads full lists: it calls
 * `fetcher(search, { signal })` only while the popup is open, with a debounced term.
 *
 * Options are normalised to `{ value, label, raw }`. `value` prop is an option object (or array when multiple).
 *
 * @param {object} props
 * @param {(search: string, ctx: { signal: AbortSignal }) => Promise<any[]|{data: any[]}>} props.fetcher
 *   e.g. `(search) => playersApi.list({ search, per_page: 20 })`
 * @param {(row: any) => { value: any, label: string }} [props.mapOption]  Defaults to `{ value: row.id, label: row.name }`.
 * @param {unknown[]} [props.queryKey]   Cache key prefix (default ['async-select']).
 * @param {boolean} [props.multiple]
 * @param {object|object[]|null} props.value
 * @param {(value) => void} props.onChange
 * @param {string} [props.label]
 * @param {string} [props.placeholder]
 * @param {number} [props.minChars=0]
 */
export default function AsyncAutocomplete({ fetcher, mapOption = defaultMap, queryKey = ['async-select'], multiple = false, value, onChange, label, placeholder, minChars = 0, size, error, helperText, disabled, required, inputRef, onBlur, name, sx, textFieldProps }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const term = useDebounce(input, 300)
  const enabled = open && term.length >= minChars

  const query = useQuery({
    queryKey: [...queryKey, 'search', term],
    queryFn: async ({ signal }) => {
      const res = await fetcher(term, { signal })
      const rows = Array.isArray(res) ? res : res?.data || []
      return rows.map(mapOption)
    },
    enabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  })

  const options = query.data || []
  return (
    <Autocomplete
      sx={sx}
      multiple={multiple}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      value={value ?? (multiple ? [] : null)}
      onChange={(_, v) => onChange(v)}
      inputValue={input}
      onInputChange={(_, v, reason) => reason !== 'reset' && setInput(v)}
      options={options}
      filterOptions={(x) => x}
      getOptionLabel={(o) => (typeof o === 'object' ? o?.label ?? '' : String(o ?? ''))}
      isOptionEqualToValue={(a, b) => String(a?.value) === String(b?.value)}
      loading={query.isFetching}
      disabled={disabled}
      size={size}
      onBlur={onBlur}
      noOptionsText={term.length < minChars ? t('common.typeToSearch') : t('common.noOptions')}
      loadingText={t('common.loading')}
      renderInput={(params) => (
        <TextField
          {...params}
          name={name}
          inputRef={inputRef}
          label={label}
          placeholder={placeholder || t('common.typeToSearch')}
          error={error}
          helperText={helperText}
          required={required}
          {...textFieldProps}
          slotProps={{
            input: {
              ...params.InputProps,
              endAdornment: (
                <>
                  {query.isFetching ? <CircularProgress color="inherit" size={16} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  )
}
