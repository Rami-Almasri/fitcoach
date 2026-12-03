/**
 * Locale-aware formatting helpers built on Intl.
 *
 * The active language, gym currency, timezone and units are pushed here by the
 * providers (`setFormatContext`). Every function also accepts per-call overrides.
 * Inside React prefer `useFormat()` (src/hooks/useFormat.js) so components re-render
 * when the language or gym changes.
 */

const ctx = {
  locale: 'en',
  currency: 'USD',
  timezone: undefined,
  units: { weight: 'kg', distance: 'km', height: 'cm' },
}

/** Updates the global formatting context (called by AuthProvider / i18n). */
export function setFormatContext(next) {
  Object.entries(next || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') ctx[k] = k === 'units' ? { ...ctx.units, ...v } : v
  })
}

export function getFormatContext() {
  return { ...ctx, units: { ...ctx.units } }
}

const intlLocale = (locale) => {
  const l = locale || ctx.locale || 'en'
  return l === 'ar' ? 'ar-EG' : l
}

function toDate(value) {
  if (value === null || value === undefined || value === '') return null
  const d =
    value instanceof Date
      ? value
      : new Date(typeof value === 'number' && value < 1e12 ? value * 1000 : value)
  return Number.isNaN(d.getTime()) ? null : d
}

function safeTz(tz) {
  if (!tz) return undefined
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return tz
  } catch {
    return undefined
  }
}

/** formatDate('2026-03-02') → "Mar 2, 2026". Extra Intl options override the default style. */
export function formatDate(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  const { locale, timezone, ...intl } = options
  const opts = Object.keys(intl).length ? intl : { dateStyle: 'medium' }
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: safeTz(timezone ?? ctx.timezone), ...opts }).format(d)
}

/** formatDateTime(value) → "Mar 2, 2026, 6:30 PM" */
export function formatDateTime(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  const { locale, timezone, ...intl } = options
  const opts = Object.keys(intl).length ? intl : { dateStyle: 'medium', timeStyle: 'short' }
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: safeTz(timezone ?? ctx.timezone), ...opts }).format(d)
}

/** formatTime(value) → "6:30 PM" */
export function formatTime(value, options = {}) {
  return formatDateTime(value, { timeStyle: 'short', ...options })
}

const REL_UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
]

/** formatRelative(date) → "3 hours ago" / "in 2 days" */
export function formatRelative(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  const diff = Math.round((d.getTime() - Date.now()) / 1000)
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat(intlLocale(options.locale), { numeric: 'auto', style: options.style || 'long' })
  if (abs < 45) return rtf.format(0, 'second')
  const [unit, secs] = REL_UNITS.find(([, s]) => abs >= s) || REL_UNITS[REL_UNITS.length - 1]
  return rtf.format(Math.round(diff / secs), unit)
}

/** formatNumber(12345.6) → "12,345.6"; `{ compact: true }` → "12K". */
export function formatNumber(value, options = {}) {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return '—'
  const { locale, compact, ...intl } = options
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: 2,
    ...(compact ? { notation: 'compact', maximumFractionDigits: 1 } : {}),
    ...intl,
  }).format(n)
}

/** formatPercent(0.42) → "42%" (expects a ratio unless `{ isRatio: false }`). */
export function formatPercent(value, options = {}) {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return '—'
  const { isRatio = true, locale, ...intl } = options
  return new Intl.NumberFormat(intlLocale(locale), { style: 'percent', maximumFractionDigits: 1, ...intl }).format(
    isRatio ? n : n / 100,
  )
}

/** formatCurrency(49.9, 'EGP') — currency defaults to the gym currency. */
export function formatCurrency(amount, currency, options = {}) {
  const n = Number(amount)
  if (amount === null || amount === undefined || amount === '' || Number.isNaN(n)) return '—'
  const { locale, ...intl } = options
  const cur = currency || ctx.currency || 'USD'
  try {
    return new Intl.NumberFormat(intlLocale(locale), { style: 'currency', currency: cur, ...intl }).format(n)
  } catch {
    return `${formatNumber(n, { locale })} ${cur}`
  }
}

const WEIGHT_UNITS = { kg: 'kilogram', lb: 'pound', lbs: 'pound', g: 'gram' }

/** formatWeight(80, 'kg') → "80 kg" (unit defaults to the gym's units.weight). */
export function formatWeight(value, unit, options = {}) {
  const n = Number(value)
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return '—'
  const u = String(unit || ctx.units.weight || 'kg').toLowerCase()
  const { locale, ...intl } = options
  const intlUnit = WEIGHT_UNITS[u]
  if (intlUnit) {
    try {
      return new Intl.NumberFormat(intlLocale(locale), {
        style: 'unit',
        unit: intlUnit,
        unitDisplay: 'short',
        maximumFractionDigits: 1,
        ...intl,
      }).format(n)
    } catch {
      /* fall through */
    }
  }
  return `${formatNumber(n, { locale, maximumFractionDigits: 1 })} ${u}`
}

/**
 * formatDuration(3725) → "1:02:05"; formatDuration(95, { style: 'long' }) → "1 min, 35 sec".
 */
export function formatDuration(seconds, options = {}) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const loc = intlLocale(options.locale)
  if (options.style === 'long') {
    const nf = (v, unit) => new Intl.NumberFormat(loc, { style: 'unit', unit, unitDisplay: 'short' }).format(v)
    const parts = []
    if (h) parts.push(nf(h, 'hour'))
    if (m) parts.push(nf(m, 'minute'))
    if (s || !parts.length) parts.push(nf(s, 'second'))
    return parts.join(' ')
  }
  const pad = (v) => new Intl.NumberFormat(loc, { minimumIntegerDigits: 2, useGrouping: false }).format(v)
  const lead = new Intl.NumberFormat(loc, { useGrouping: false }).format(h || m)
  return h ? `${lead}:${pad(m)}:${pad(s)}` : `${lead}:${pad(s)}`
}
