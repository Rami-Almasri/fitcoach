import { useCallback, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * URL encoding per filter type:
 *  select/text/boolean/asyncSelect → "value" · multiselect → "a,b" · dateRange → "from~to"
 */
function encodeFilter(type, value) {
  if (value === undefined || value === null || value === '') return null
  if (type === 'multiselect') return Array.isArray(value) && value.length ? value.join(',') : null
  if (type === 'dateRange') return value?.from || value?.to ? `${value.from || ''}~${value.to || ''}` : null
  if (type === 'asyncSelect') return typeof value === 'object' ? value.value ?? null : value
  return String(value)
}

function decodeFilter(type, raw) {
  if (raw === null || raw === undefined || raw === '') return type === 'multiselect' ? [] : type === 'dateRange' ? { from: '', to: '' } : ''
  if (type === 'multiselect') return raw.split(',').filter(Boolean)
  if (type === 'dateRange') {
    const [from = '', to = ''] = raw.split('~')
    return { from, to }
  }
  return raw
}

function isEmptyFilter(v) {
  if (v === undefined || v === null || v === '') return true
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'object' && 'from' in v) return !v.from && !v.to
  if (typeof v === 'object' && 'value' in v) return v.value === undefined || v.value === null || v.value === ''
  return false
}

/**
 * Default mapping of a filter value into API params under `filter[...]`.
 * dateRange → filter[key][from], filter[key][to]; asyncSelect object → its value.
 */
function filterToParam(def, value) {
  if (def.toParams) return def.toParams(value)
  if (def.type === 'dateRange') return { [def.key]: { from: value.from || undefined, to: value.to || undefined } }
  if (def.type === 'asyncSelect' && typeof value === 'object') return { [def.key]: value.value }
  return { [def.key]: value }
}

/**
 * Server-side table state (page / per_page / sort / search / filters), optionally synced to the URL.
 *
 * @param {object} [options]
 * @param {{ key: string, type: string, toParams?: (value) => object }[]} [options.filters]
 * @param {string} [options.defaultSort]      e.g. '-created_at'
 * @param {number} [options.defaultPerPage=20]
 * @param {boolean} [options.syncUrl=true]
 * @param {string} [options.urlKey]           Prefix for URL keys when a page has several tables.
 * @param {object} [options.extraParams]      Always merged into params (e.g. `{ trashed: 1 }`).
 * @returns {{ page, perPage, sort, search, filters, params, activeFilterCount,
 *   setPage, setPerPage, setSort, toggleSort, setSearch, setFilter, resetFilters }}
 *   `params` is ready for `resource.list(params)`: `{ page, per_page, sort, search, filter: {...} }`.
 */
export default function useServerTable({ filters = [], defaultSort = '', defaultPerPage = 20, syncUrl = true, urlKey = '', extraParams } = {}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const p = urlKey ? `${urlKey}_` : ''
  const initial = () => {
    const get = (k) => (syncUrl ? searchParams.get(p + k) : null)
    const f = {}
    filters.forEach((def) => {
      f[def.key] = decodeFilter(def.type, get(`f_${def.key}`) ?? (def.defaultValue !== undefined ? encodeFilter(def.type, def.defaultValue) : null))
    })
    return {
      page: Math.max(1, Number(get('page')) || 1),
      perPage: Number(get('per_page')) || defaultPerPage,
      sort: get('sort') ?? defaultSort,
      search: get('search') ?? '',
      filters: f,
    }
  }
  const [state, setState] = useState(initial)
  const stateRef = useRef(state)
  stateRef.current = state

  const writeUrl = useCallback(
    (next) => {
      if (!syncUrl) return
      setSearchParams(
        (prev) => {
          const sp = new URLSearchParams(prev)
          const set = (k, v, def) => (v === null || v === undefined || v === '' || v === def ? sp.delete(p + k) : sp.set(p + k, String(v)))
          set('page', next.page, 1)
          set('per_page', next.perPage, defaultPerPage)
          set('sort', next.sort, defaultSort)
          set('search', next.search, '')
          filters.forEach((def) => set(`f_${def.key}`, encodeFilter(def.type, next.filters[def.key]), null))
          return sp
        },
        { replace: true },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [syncUrl, p, defaultPerPage, defaultSort, setSearchParams, filters.map((f) => f.key).join('|')],
  )

  const update = useCallback(
    (patch) => {
      const prev = stateRef.current
      const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }
      stateRef.current = next
      setState(next)
      writeUrl(next)
    },
    [writeUrl],
  )

  const setPage = useCallback((page) => update({ page }), [update])
  const setPerPage = useCallback((perPage) => update({ perPage, page: 1 }), [update])
  const setSort = useCallback((sort) => update({ sort, page: 1 }), [update])
  const toggleSort = useCallback(
    (field) =>
      update((prev) => {
        if (prev.sort === field) return { sort: `-${field}`, page: 1 }
        if (prev.sort === `-${field}`) return { sort: defaultSort === field || defaultSort === `-${field}` ? field : '', page: 1 }
        return { sort: field, page: 1 }
      }),
    [update, defaultSort],
  )
  const setSearch = useCallback((search) => update({ search, page: 1 }), [update])
  const setFilter = useCallback((key, value) => update((prev) => ({ filters: { ...prev.filters, [key]: value }, page: 1 })), [update])
  const resetFilters = useCallback(
    () =>
      update(() => {
        const f = {}
        filters.forEach((def) => (f[def.key] = decodeFilter(def.type, null)))
        return { filters: f, search: '', page: 1 }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update, filters.map((f) => f.key).join('|')],
  )

  const params = useMemo(() => {
    const filter = {}
    filters.forEach((def) => {
      const v = state.filters[def.key]
      if (!isEmptyFilter(v)) Object.assign(filter, filterToParam(def, v))
    })
    const base = { page: state.page, per_page: state.perPage }
    if (state.sort) base.sort = state.sort
    if (state.search) base.search = state.search
    if (Object.keys(filter).length) base.filter = filter
    return { ...base, ...(extraParams || {}) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, JSON.stringify(extraParams || {})])

  const activeFilterCount = filters.filter((def) => !isEmptyFilter(state.filters[def.key])).length

  return { ...state, params, activeFilterCount, setPage, setPerPage, setSort, toggleSort, setSearch, setFilter, resetFilters }
}
