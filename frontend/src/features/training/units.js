import { useMemo } from 'react'
import { useAuth } from '../../app/AuthProvider'
import useFormat from '../../hooks/useFormat'

const KG_PER_LB = 0.45359237

/** Weight is stored in kg by the API; display follows the gym's `units.weight` (kg | lb). */
export function useWeightUnit() {
  const { user } = useAuth()
  const { formatNumber } = useFormat()
  const unit = user?.gym?.units?.weight === 'lb' ? 'lb' : 'kg'
  const distanceUnit = user?.gym?.units?.distance === 'mi' ? 'mi' : 'km'
  return useMemo(() => {
    const round = (v, step = 0.5) => Math.round(v / step) * step
    const toDisplay = (kg) => (kg === null || kg === undefined || kg === '' ? '' : unit === 'lb' ? round(Number(kg) / KG_PER_LB, 0.5) : round(Number(kg), 0.25))
    const toKg = (value) => (value === null || value === undefined || value === '' ? null : unit === 'lb' ? Number(value) * KG_PER_LB : Number(value))
    const fmt = (kg) => (kg === null || kg === undefined || kg === '' ? '—' : `${formatNumber(toDisplay(kg), { maximumFractionDigits: 2 })} ${unit}`)
    const fmtVolume = (kg) => `${formatNumber(unit === 'lb' ? Number(kg || 0) / KG_PER_LB : Number(kg || 0), { maximumFractionDigits: 0 })} ${unit}`
    const fmtDistance = (m) => {
      if (m === null || m === undefined || m === '') return '—'
      const v = distanceUnit === 'mi' ? Number(m) / 1609.344 : Number(m) / 1000
      return `${formatNumber(v, { maximumFractionDigits: 2 })} ${distanceUnit}`
    }
    return { unit, distanceUnit, toDisplay, toKg, fmt, fmtVolume, fmtDistance }
  }, [unit, distanceUnit, formatNumber])
}

/** mm:ss for timers (always LTR digits for readability). */
export function clock(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(h ? 2 : 1, '0')
  return `${h ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`
}

/** Short prescription summary for a set, e.g. "6–8 × 70 kg @ RPE 8". */
export function describeTarget(set, trackingType, w, t) {
  if (!set) return ''
  const parts = []
  const reps = set.reps ?? (set.min_reps || set.max_reps ? [set.min_reps, set.max_reps].filter((v) => v != null).join('–') : null)
  const weight =
    set.weight_kg != null
      ? w.fmt(set.weight_kg)
      : set.min_weight_kg != null || set.max_weight_kg != null
        ? `${[set.min_weight_kg, set.max_weight_kg].filter((v) => v != null).map((v) => w.toDisplay(v)).join('–')} ${w.unit}`
        : set.percentage_1rm != null
          ? `${set.percentage_1rm}% 1RM`
          : null
  if (trackingType === 'weight_reps' || trackingType === 'reps') {
    if (reps) parts.push(`${reps} ${t('training.session.reps').toLowerCase()}`)
    if (weight) parts.push(weight)
  }
  if (trackingType === 'weight_time' && weight) parts.push(weight)
  if (set.duration_seconds) parts.push(clock(set.duration_seconds))
  if (set.distance_m) parts.push(w.fmtDistance(set.distance_m))
  let out = parts.join(' × ')
  if (set.rpe) out += ` @ RPE ${set.rpe}`
  else if (set.rir != null) out += ` · RIR ${set.rir}`
  return out
}

export const STATUS_COLORS = {
  scheduled: 'info',
  completed: 'success',
  partial: 'warning',
  missed: 'error',
  skipped: 'default',
  in_progress: 'primary',
  abandoned: 'default',
  cancelled: 'default',
}

export const SET_TYPE_COLORS = {
  warmup: '#2EC5FF',
  working: null,
  failure: '#FF5A5F',
  dropset: '#B47CFF',
  amrap: '#FFB020',
  backoff: '#2ED47A',
}
