import { keepPreviousData, useQuery } from '@tanstack/react-query'

/**
 * Paginated list query. `fetcher(params)` must resolve to `{ data, meta }` (e.g. `resource.list`).
 * @example const { data } = useList(['admin', 'gyms'], gymsApi.list, { page: 1, filter: { status: 'active' } })
 * @param {unknown[]|string} key
 * @param {(params: object) => Promise<{data: any[], meta: object}>} fetcher
 * @param {object} [params]
 * @param {object} [options] extra useQuery options
 */
export default function useList(key, fetcher, params = {}, options = {}) {
  const baseKey = Array.isArray(key) ? key : [key]
  return useQuery({
    queryKey: [...baseKey, 'list', params],
    queryFn: ({ signal }) => fetcher(params, { signal }),
    placeholderData: keepPreviousData,
    ...options,
  })
}
