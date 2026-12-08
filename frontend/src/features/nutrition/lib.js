import { useMemo } from 'react'
import { useTheme } from '@mui/material'
import { useAuth } from '../../app/AuthProvider'

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack']

/** Colours for macros, derived from the brand chart palette. */
export function useMacroColors() {
  const theme = useTheme()
  return useMemo(() => {
    const c = theme.fc.chart
    return { calories: theme.fc.brand.primary, protein: c[0], carbs: c[3] || c[1], fat: c[1], water: theme.palette.info.main }
  }, [theme])
}

/** Round to at most 1 decimal and drop the trailing zero. */
export const round1 = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n) * 10) / 10 : 0)

/**
 * Serving math mirroring the server (NutritionCalculator): returns the number of food servings
 * for a quantity in `unit`, or null when the unit cannot be converted.
 */
export function servingsFor(food, quantity, unit) {
  const q = Number(quantity)
  if (!food || !(q > 0)) return null
  const fu = food.serving_unit
  if (!unit || unit.code === 'serving') return q
  if (fu && unit.id === fu.id) return q / Number(food.serving_size || 1)
  if (fu?.grams_equivalent && unit.grams_equivalent) return (q * Number(unit.grams_equivalent)) / (Number(fu.grams_equivalent) * Number(food.serving_size || 1))
  return null
}

export function macrosFor(food, quantity, unit) {
  const s = servingsFor(food, quantity, unit)
  if (s === null) return null
  const m = (v) => round1(Number(v || 0) * s)
  return { calories: Math.round(Number(food.calories || 0) * s), protein_g: m(food.protein_g), carbs_g: m(food.carbs_g), fat_g: m(food.fat_g) }
}

const ML_PER_FLOZ = 29.5735

/** Water display unit follows the gym's `units.water` setting (l | oz). */
export function useWaterUnit() {
  const { user } = useAuth()
  const units = user?.gym?.units || {}
  const imperial = ['oz', 'fl_oz', 'floz'].includes(String(units.water || '').toLowerCase())
  return useMemo(
    () => ({
      imperial,
      unit: imperial ? 'fl oz' : 'ml',
      toDisplay: (ml) => (imperial ? Math.round((Number(ml) || 0) / ML_PER_FLOZ) : Math.round(Number(ml) || 0)),
      toMl: (v) => (imperial ? Math.round(Number(v) * ML_PER_FLOZ) : Math.round(Number(v))),
      quick: imperial ? [8, 16, 24] : [250, 500, 750],
    }),
    [imperial],
  )
}

/** `YYYY-MM-DD` ± n days (UTC arithmetic, timezone safe for plain dates). */
export function shiftDate(date, days) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
/** Plain-date label formatted with Intl (no timezone shifting). */
export function plainDate(date, locale, opts) {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(new Date(`${date}T00:00:00Z`))
}
