/**
 * Serialises query params the way the Laravel ListQuery expects:
 *   { search: 'jo', sort: '-created_at', page: 2, per_page: 20,
 *     filter: { status: 'active', created_at: { from: '2026-01-01', to: '2026-01-31' }, tags: [1, 2] } }
 * → search=jo&sort=-created_at&page=2&per_page=20&filter[status]=active
 *   &filter[created_at][from]=2026-01-01&filter[created_at][to]=2026-01-31&filter[tags][]=1&filter[tags][]=2
 *
 * Empty values (undefined, null, '', empty arrays/objects) are dropped. Booleans become 1/0.
 * @param {Record<string, any>} params
 * @returns {string}
 */
export function serializeParams(params = {}) {
  const parts = []
  const push = (key, value) => parts.push(`${encodeURIComponent(key).replace(/%5B/g, '[').replace(/%5D/g, ']')}=${encodeURIComponent(value)}`)

  const walk = (prefix, value) => {
    if (value === undefined || value === null || value === '') return
    if (value instanceof Date) return push(prefix, value.toISOString())
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v !== undefined && v !== null && v !== '') walk(`${prefix}[]`, v)
      })
      return
    }
    if (typeof value === 'object') {
      Object.entries(value).forEach(([k, v]) => walk(`${prefix}[${k}]`, v))
      return
    }
    if (typeof value === 'boolean') return push(prefix, value ? '1' : '0')
    push(prefix, value)
  }

  Object.entries(params || {}).forEach(([k, v]) => walk(k, v))
  return parts.join('&')
}
