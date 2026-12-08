import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded'
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded'
import { useFieldArray } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useFieldControl } from './shared'

/**
 * Repeatable group of fields (useFieldArray).
 *
 * @example
 * <FormRepeater name="sets" defaultItem={{ reps: 10, weight: null }} addLabel={t('workouts.addSet')}
 *   renderItem={({ index, name }) => <FormNumberField name={`${name}.reps`} label="Reps" />} />
 *
 * @param {{ name: string, control?: object, renderItem: ({ index: number, name: string, field: object }) => React.ReactNode,
 *   defaultItem?: object, addLabel?: string, label?: React.ReactNode, min?: number, max?: number, sortable?: boolean,
 *   emptyText?: React.ReactNode }} props
 *   `name` passed to renderItem is the item path (e.g. "sets.2").
 */
export default function FormRepeater({ name, control, renderItem, defaultItem = {}, addLabel, label, min = 0, max = Infinity, sortable = true, emptyText }) {
  const { t } = useTranslation()
  const c = useFieldControl(control)
  const { fields, append, remove, move } = useFieldArray({ control: c, name })
  return (
    <Box>
      {label && (
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
          {label}
        </Typography>
      )}
      <Stack spacing={1.25}>
        {fields.length === 0 && emptyText && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center', border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 3 }}>
            {emptyText}
          </Typography>
        )}
        {fields.map((field, index) => (
          <Stack key={field.id} direction="row" spacing={1} alignItems="flex-start" sx={{ p: 1.5, borderRadius: 3, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Box sx={{ width: 26, height: 26, borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: 'action.selected', fontSize: '0.75rem', fontWeight: 700, mt: 1, flexShrink: 0 }} className="fc-num">
              {index + 1}
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>{renderItem({ index, name: `${name}.${index}`, field })}</Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.25} sx={{ mt: 0.5 }}>
              {sortable && (
                <>
                  <Tooltip title={t('form.moveUp')}>
                    <span>
                      <IconButton size="small" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={t('form.moveUp')}>
                        <ArrowUpwardRoundedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title={t('form.moveDown')}>
                    <span>
                      <IconButton size="small" disabled={index === fields.length - 1} onClick={() => move(index, index + 1)} aria-label={t('form.moveDown')}>
                        <ArrowDownwardRoundedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </>
              )}
              <Tooltip title={t('common.remove')}>
                <span>
                  <IconButton size="small" color="error" disabled={fields.length <= min} onClick={() => remove(index)} aria-label={t('common.remove')}>
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>
        ))}
      </Stack>
      <Button sx={{ mt: 1.5 }} variant="soft" color="inherit" startIcon={<AddRoundedIcon />} disabled={fields.length >= max} onClick={() => append(typeof defaultItem === 'function' ? defaultItem() : { ...defaultItem })}>
        {addLabel || t('form.addItem')}
      </Button>
    </Box>
  )
}
