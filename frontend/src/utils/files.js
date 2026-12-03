/**
 * File helpers shared by upload components and the resource factory.
 */

/** Human readable byte size, e.g. "1.2 MB". */
export function formatBytes(bytes, locale) {
  if (!Number.isFinite(bytes)) return ''
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = bytes
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i += 1
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: i ? 1 : 0 }).format(v)} ${units[i]}`
}

/**
 * Checks a file against an accept list ("image/*", "image/png", ".pdf").
 * @param {File} file
 * @param {string|string[]} accept
 */
export function matchesAccept(file, accept) {
  if (!accept) return true
  const list = (Array.isArray(accept) ? accept : accept.split(','))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  if (!list.length) return true
  const type = (file.type || '').toLowerCase()
  const name = (file.name || '').toLowerCase()
  return list.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule)
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
    return type === rule
  })
}

/** True when value is a File/Blob. */
export function isFileLike(value) {
  return (
    (typeof File !== 'undefined' && value instanceof File) ||
    (typeof Blob !== 'undefined' && value instanceof Blob)
  )
}

/** Recursively checks whether a payload contains any File/Blob. */
export function containsFile(value) {
  if (isFileLike(value)) return true
  if (Array.isArray(value)) return value.some(containsFile)
  if (value && typeof value === 'object' && !(value instanceof Date)) return Object.values(value).some(containsFile)
  return false
}

/**
 * Converts a (nested) object into FormData using Laravel bracket notation:
 * `{ a: { b: 1 }, tags: ['x'] }` → `a[b]=1`, `tags[0]=x`. Booleans become 1/0, null becomes ''.
 */
export function toFormData(data, form = new FormData(), prefix = '') {
  if (data === undefined) return form
  if (isFileLike(data)) {
    form.append(prefix, data)
  } else if (data instanceof Date) {
    form.append(prefix, data.toISOString())
  } else if (Array.isArray(data)) {
    data.forEach((v, i) => toFormData(v, form, `${prefix}[${i}]`))
  } else if (data !== null && typeof data === 'object') {
    Object.entries(data).forEach(([k, v]) => toFormData(v, form, prefix ? `${prefix}[${k}]` : k))
  } else if (prefix) {
    if (typeof data === 'boolean') form.append(prefix, data ? '1' : '0')
    else form.append(prefix, data === null ? '' : String(data))
  }
  return form
}
