import { useQuery } from '@tanstack/react-query'
import { measurementTypesApi } from '../api'

/** Active measurement types (shared lookup, localized by the API). */
export default function useMeasurementTypes() {
  return useQuery({ queryKey: ['progress', 'measurement-types'], queryFn: measurementTypesApi.lookup, staleTime: 5 * 60 * 1000 })
}

/** Slugs where a decrease is the favourable direction (technical heuristic for delta colouring). */
export const lowerIsBetter = (type) => /fat|waist|hip/.test(type?.slug || '')
export const neutralDelta = (type) => /weight/.test(type?.slug || '')
