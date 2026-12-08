/**
 * Presentational maps only (status → colour). Business values themselves come from the API.
 * Unknown statuses fall back to the neutral chip colour.
 */
export const GYM_STATUS = {
  active: { color: 'success' },
  trial: { color: 'info', labelKey: 'admin.status.trial' },
  suspended: { color: 'error' },
  cancelled: { color: 'default' },
}

export const PERSON_STATUS = {
  active: { color: 'success' },
  inactive: { color: 'default' },
  suspended: { color: 'error' },
  paused: { color: 'warning', labelKey: 'admin.status.paused' },
  lead: { color: 'info', labelKey: 'admin.status.lead' },
  pending: { color: 'warning' },
}

export const GOAL_STATUS = {
  active: { color: 'primary' },
  achieved: { color: 'success', labelKey: 'admin.status.achieved' },
  abandoned: { color: 'default', labelKey: 'admin.status.abandoned' },
  paused: { color: 'warning', labelKey: 'admin.status.paused' },
}

export const HEALTH_STATUS = {
  ok: { color: 'success', labelKey: 'admin.health.ok' },
  degraded: { color: 'warning', labelKey: 'admin.health.degraded' },
  down: { color: 'error', labelKey: 'admin.health.down' },
  error: { color: 'error', labelKey: 'admin.health.down' },
}

/** Week-day keys accepted by the backend (business_hours / availability). */
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

/** Social network keys accepted by the backend validation. */
export const SOCIAL_NETWORKS = ['website', 'instagram', 'facebook', 'x', 'tiktok', 'youtube', 'linkedin', 'snapchat', 'whatsapp', 'telegram']
/** Networks that the gym validation requires to be full URLs. */
export const URL_NETWORKS = ['website', 'facebook', 'instagram', 'x', 'twitter', 'tiktok', 'youtube', 'linkedin']

/** Status options for selects: values mirror backend enums, labels are translated. */
export const statusOptions = (t, values) => values.map((v) => ({ value: v, label: t(`status.${v}`, { defaultValue: t(`admin.status.${v}`, { defaultValue: v }) }) }))

export const GYM_STATUSES = ['active', 'trial', 'suspended', 'cancelled']
export const PLAYER_STATUSES = ['active', 'inactive', 'suspended', 'paused', 'lead']
export const COACH_STATUSES = ['active', 'suspended', 'inactive']
export const GOAL_STATUSES = ['active', 'achieved', 'abandoned', 'paused']
export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say']
export const VISIBILITIES = ['private', 'coach', 'gym']
export const CUSTOM_FIELD_TYPES = ['text', 'textarea', 'number', 'select', 'multiselect', 'boolean', 'date']
export const CUSTOM_FIELD_ENTITIES = ['player', 'coach']

/** "general.app_name" → "App name". */
export function humanize(key) {
  const last = String(key || '').split('.').pop() || ''
  const s = last.replace(/[_-]+/g, ' ').trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Picks `translations.<field>` (object {en, ar}) or wraps a plain string. */
export function translatable(row, field) {
  const tr = row?.translations?.[field]
  if (tr && typeof tr === 'object' && Object.keys(tr).length) return { en: '', ar: '', ...tr }
  return { en: row?.[field] || '', ar: '' }
}

/** Drops empty locales from a translatable value; returns null when all empty. */
export function cleanTranslatable(v) {
  if (!v || typeof v !== 'object') return v || null
  const out = {}
  Object.entries(v).forEach(([k, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') out[k] = val
  })
  return Object.keys(out).length ? out : null
}

/** Normalises business hours from either `{mon:{closed,open,close}}` or legacy `{mon:[open, close]}`. */
export function normalizeHours(raw) {
  const out = {}
  WEEKDAYS.forEach((d) => {
    const v = raw?.[d]
    if (Array.isArray(v)) out[d] = { closed: false, open: v[0] || '09:00', close: v[1] || '17:00' }
    else if (v && typeof v === 'object') out[d] = { closed: Boolean(v.closed), open: v.open || '09:00', close: v.close || '17:00' }
    else out[d] = { closed: true, open: '09:00', close: '17:00' }
  })
  return out
}

/** Hours for the API: closed days keep `closed: true` with null times. */
export function serializeHours(hours) {
  const out = {}
  WEEKDAYS.forEach((d) => {
    const v = hours?.[d] || {}
    out[d] = v.closed ? { closed: true, open: null, close: null } : { closed: false, open: v.open || null, close: v.close || null }
  })
  return out
}

/** Drops empty strings from a key→value map; null when empty. */
export function compactMap(obj) {
  const out = {}
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') out[k] = v
  })
  return out
}

/** Builds the partial-update payload from dirty fields only (keeps PUT semantics safe for `sometimes` rules). */
export function pickDirty(values, dirtyFields) {
  const out = {}
  Object.keys(dirtyFields || {}).forEach((k) => {
    out[k] = values[k]
  })
  return out
}
