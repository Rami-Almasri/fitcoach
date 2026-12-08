import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth, usePortal } from '../../../app/AuthProvider'
import { lookupsApi, playersApiFor } from '../api'

/** Resolves the players API + base path for the current portal (admin or coach). */
export default function usePlayerPortal() {
  const { current } = usePortal()
  const portal = current === 'coach' ? 'coach' : 'admin'
  const api = useMemo(() => playersApiFor(portal), [portal])
  return { portal, api, base: `/${portal}/players`, queryKey: [portal, 'players'] }
}

/** Experience levels + training goals for selects/filters (from GET /lookups). */
export function usePlayerLookups() {
  return useQuery({ queryKey: ['lookups', 'player'], queryFn: () => lookupsApi.get('experience_levels,training_goals'), staleTime: 5 * 60 * 1000 })
}

const LB = 2.20462
const IN = 2.54

/** Gym unit helpers: API stores kg / cm; UI shows the gym's units. */
export function useUnits() {
  const { user } = useAuth()
  const units = user?.gym?.units || {}
  const weight = units.weight === 'lb' ? 'lb' : 'kg'
  const height = units.height === 'ft_in' ? 'in' : 'cm'
  const round = (v, d = 1) => (v === null || v === undefined || v === '' ? null : Math.round(Number(v) * 10 ** d) / 10 ** d)
  return {
    weight,
    height,
    weightIn: (kg) => (kg == null ? null : round(weight === 'lb' ? kg * LB : kg)),
    weightOut: (v) => (v == null || v === '' ? null : round(weight === 'lb' ? v / LB : v, 2)),
    heightIn: (cm) => (cm == null ? null : round(height === 'in' ? cm / IN : cm)),
    heightOut: (v) => (v == null || v === '' ? null : round(height === 'in' ? v * IN : v, 1)),
    formatHeight: (cm) => {
      if (cm == null) return null
      if (height === 'in') {
        const total = cm / IN
        return `${Math.floor(total / 12)}′ ${Math.round(total % 12)}″`
      }
      return `${round(cm)} cm`
    },
  }
}
