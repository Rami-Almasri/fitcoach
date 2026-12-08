/**
 * Helpers that turn `GET /admin/cms/section-types` field specs into form values and back into strict API payloads.
 * Field types: text|markdown (translatable), string, url, video_url, media, integer, number, boolean, enum, ids, ref, list.
 */
const TRANSLATABLE = new Set(['text', 'markdown'])

const toLocaleMap = (v) => {
  if (v && typeof v === 'object' && !Array.isArray(v)) return { en: v.en ?? '', ar: v.ar ?? '' }
  return { en: typeof v === 'string' ? v : '', ar: '' }
}

/** Empty form value for one field. */
export function emptyValue(field) {
  if (TRANSLATABLE.has(field.type)) return { en: '', ar: '' }
  if (field.type === 'boolean') return true
  if (field.type === 'enum') return field.default ?? (field.required ? field.values?.[0] : '') ?? ''
  if (field.type === 'list') return Array.from({ length: Math.max(1, field.min || 0) }, () => emptyItem(field.item_fields))
  if (field.type === 'ids') return ''
  if (field.type === 'media' || field.type === 'ref' || field.type === 'integer' || field.type === 'number') return ''
  return ''
}

export function emptyItem(fields = []) {
  return Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]))
}

/** Default data for a new section of `schema`. */
export function defaultData(schema) {
  return emptyItem(schema?.fields || [])
}

/** API data → form values (every schema key present, translatables as {en, ar}, ids as "1, 2"). */
export function toFormData(fields = [], data = {}) {
  const out = {}
  fields.forEach((f) => {
    const v = data?.[f.name]
    if (v === undefined || v === null) {
      out[f.name] = f.type === 'boolean' ? false : f.type === 'list' ? [] : emptyValue(f)
      return
    }
    if (TRANSLATABLE.has(f.type)) out[f.name] = toLocaleMap(v)
    else if (f.type === 'list') out[f.name] = (Array.isArray(v) ? v : []).map((item) => toFormData(f.item_fields, item))
    else if (f.type === 'ids') out[f.name] = Array.isArray(v) ? v.join(', ') : String(v)
    else if (f.type === 'boolean') out[f.name] = Boolean(v)
    else out[f.name] = v
  })
  return out
}

/** Form values → strict payload: empty values dropped, numbers/ids parsed, translations without empty locales. */
export function toPayloadData(fields = [], values = {}) {
  const out = {}
  fields.forEach((f) => {
    const v = values?.[f.name]
    if (TRANSLATABLE.has(f.type)) {
      const map = Object.fromEntries(Object.entries(v || {}).filter(([, s]) => typeof s === 'string' && s.trim() !== ''))
      if (Object.keys(map).length) out[f.name] = map
    } else if (f.type === 'list') {
      const items = (Array.isArray(v) ? v : []).map((item) => toPayloadData(f.item_fields, item)).filter((item) => Object.keys(item).length)
      if (items.length || f.required) out[f.name] = items
    } else if (f.type === 'ids') {
      const ids = String(v ?? '')
        .split(/[\s,]+/)
        .map((s) => parseInt(s, 10))
        .filter((n) => Number.isInteger(n) && n > 0)
      if (ids.length) out[f.name] = [...new Set(ids)]
    } else if (f.type === 'boolean') {
      out[f.name] = Boolean(v)
    } else if (['integer', 'number', 'media', 'ref'].includes(f.type)) {
      if (v !== '' && v !== null && v !== undefined && !Number.isNaN(Number(v))) out[f.name] = f.type === 'number' ? Number(v) : parseInt(v, 10)
    } else if (typeof v === 'string') {
      if (v.trim() !== '') out[f.name] = v.trim()
    } else if (v !== null && v !== undefined && v !== '') {
      out[f.name] = v
    }
  })
  return out
}

/** Short text used as the collapsed section summary (first heading-like value). */
export function sectionSummary(values = {}, lang = 'en') {
  for (const key of ['heading', 'title', 'button_label', 'caption', 'alt']) {
    const v = values[key]
    const s = typeof v === 'string' ? v : v?.[lang] || v?.en
    if (s) return s
  }
  if (Array.isArray(values.items)) return `${values.items.length} ×`
  return ''
}
