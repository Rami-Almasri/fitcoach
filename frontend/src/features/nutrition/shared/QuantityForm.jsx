import { useEffect, useMemo, useState } from 'react'
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import useFormat from '../../../hooks/useFormat'
import { macrosFor, useMacroColors } from '../lib'
import { useServingUnits } from './FoodSearch'

/**
 * Quantity + serving unit for a food, with a live macro preview.
 * Calls `onChange({ quantity, serving_unit_id, macros, valid })` whenever it changes.
 */
export default function QuantityForm({ food, initial, onChange, children }) {
  const { t } = useTranslation()
  const { formatNumber } = useFormat()
  const colors = useMacroColors()
  const units = useServingUnits()
  const list = units.data?.data || []
  const [qty, setQty] = useState(initial?.quantity ?? food.serving_size ?? 1)
  const [unitId, setUnitId] = useState(initial?.serving_unit_id ?? food.serving_unit_id ?? food.serving_unit?.id ?? '')
  const unit = list.find((u) => u.id === Number(unitId)) || (food.serving_unit?.id === Number(unitId) ? food.serving_unit : null)
  const macros = useMemo(() => macrosFor(food, qty, unit), [food, qty, unit])
  const valid = Boolean(macros) && Number(qty) > 0

  useEffect(() => {
    onChange({ quantity: Number(qty), serving_unit_id: unitId ? Number(unitId) : null, macros, valid })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qty, unitId, macros, valid])

  const cells = macros ? [['calories', macros.calories, colors.calories, t('nutrition.kcal')], ['protein', macros.protein_g, colors.protein, 'g'], ['carbs', macros.carbs_g, colors.carbs, 'g'], ['fat', macros.fat_g, colors.fat, 'g']] : []
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1.5}>
        <TextField
          label={t('nutrition.quantity')} type="number" value={qty} onChange={(e) => setQty(e.target.value)} size="small" sx={{ flex: 1 }}
          error={!(Number(qty) > 0)} slotProps={{ htmlInput: { min: 0, step: 'any', inputMode: 'decimal' } }}
        />
        <TextField select label={t('nutrition.unit')} value={unitId} onChange={(e) => setUnitId(e.target.value)} size="small" sx={{ flex: 1 }}>
          {(list.length ? list : food.serving_unit ? [food.serving_unit] : []).map((u) => <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>)}
        </TextField>
      </Stack>
      {children}
      <Box sx={{ borderRadius: 3, p: 1.5, bgcolor: 'action.hover' }} aria-live="polite">
        {macros ? (
          <Stack direction="row" justifyContent="space-between">
            {cells.map(([k, v, color, unitLabel]) => (
              <Box key={k} sx={{ textAlign: 'center', flex: 1 }}>
                <Typography className="fc-num" sx={{ fontWeight: 800, fontSize: k === 'calories' ? 22 : 18, color }}>{formatNumber(v)}</Typography>
                <Typography variant="caption" color="text.secondary">{k === 'calories' ? unitLabel : `${t(`nutrition.macro.${k}`)}`}</Typography>
              </Box>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" color="error" textAlign="center">{t('nutrition.unitIncompatible')}</Typography>
        )}
      </Box>
    </Stack>
  )
}
