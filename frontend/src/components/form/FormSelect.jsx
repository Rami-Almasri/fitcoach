import { Checkbox, Chip, ListItemText, MenuItem, Stack, TextField } from '@mui/material'
import { Controller } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useFieldControl, useRules } from './shared'

/**
 * RHF-bound select for SMALL static option lists (enums, units). For server lists use FormAsyncSelect.
 * @param {{ name: string, control?: object, options: {value: any, label: React.ReactNode, disabled?: boolean}[],
 *   label?: React.ReactNode, required?: boolean, rules?: object, allowEmpty?: boolean, emptyLabel?: string, helperText?: React.ReactNode }} props
 */
export default function FormSelect({ name, control, options = [], rules, required, allowEmpty = false, emptyLabel, helperText, ...rest }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const { t } = useTranslation()
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => (
        <TextField
          select
          {...rest}
          {...field}
          inputRef={field.ref}
          value={field.value ?? ''}
          required={required}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message || helperText}
        >
          {allowEmpty && (
            <MenuItem value="">
              <em>{emptyLabel || t('common.none')}</em>
            </MenuItem>
          )}
          {options.map((o) => (
            <MenuItem key={String(o.value)} value={o.value} disabled={o.disabled}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  )
}

/**
 * RHF-bound multi select (value: array) with chips.
 * @param {{ name: string, control?: object, options: {value: any, label: string}[], label?: React.ReactNode, required?: boolean, rules?: object, helperText?: React.ReactNode }} props
 */
export function FormMultiSelect({ name, control, options = [], rules, required, helperText, ...rest }) {
  const c = useFieldControl(control)
  const r = useRules(rules, required)
  const labelOf = (v) => options.find((o) => o.value === v)?.label ?? v
  return (
    <Controller
      name={name}
      control={c}
      rules={r}
      render={({ field, fieldState }) => {
        const value = Array.isArray(field.value) ? field.value : []
        return (
          <TextField
            select
            {...rest}
            name={field.name}
            onBlur={field.onBlur}
            inputRef={field.ref}
            value={value}
            onChange={(e) => field.onChange(e.target.value)}
            required={required}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message || helperText}
            slotProps={{
              select: {
                multiple: true,
                renderValue: (sel) => (
                  <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
                    {sel.map((v) => (
                      <Chip key={String(v)} size="small" label={labelOf(v)} />
                    ))}
                  </Stack>
                ),
              },
            }}
          >
            {options.map((o) => (
              <MenuItem key={String(o.value)} value={o.value}>
                <Checkbox size="small" checked={value.includes(o.value)} sx={{ p: 0.5 }} />
                <ListItemText>{o.label}</ListItemText>
              </MenuItem>
            ))}
          </TextField>
        )
      }}
    />
  )
}
