/** Technical enum values mirrored from the backend models (labels live in i18n). */

export const MEMBERSHIP_STATUSES = ['pending', 'trial', 'active', 'paused', 'past_due', 'cancelled', 'expired']
export const INVOICE_STATUSES = ['draft', 'open', 'paid', 'void', 'uncollectible']
export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'refunded', 'partially_refunded', 'cancelled']
export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'card_terminal', 'cheque', 'other']
export const INTERVALS = ['one_time', 'day', 'week', 'month', 'year']
export const PROVIDERS = ['manual', 'stripe']

const map = (entries) => Object.fromEntries(entries.map(([k, color]) => [k, { color, labelKey: undefined }]))

export const MEMBERSHIP_STATUS = map([
  ['pending', 'info'], ['trial', 'secondary'], ['active', 'success'], ['paused', 'warning'], ['past_due', 'error'], ['cancelled', 'default'], ['expired', 'default'],
])
export const INVOICE_STATUS = map([['draft', 'default'], ['open', 'info'], ['paid', 'success'], ['void', 'default'], ['uncollectible', 'error']])
export const PAYMENT_STATUS = map([
  ['pending', 'info'], ['succeeded', 'success'], ['failed', 'error'], ['refunded', 'warning'], ['partially_refunded', 'warning'], ['cancelled', 'default'],
])
export const COUPON_STATUS = { active: { color: 'success' }, inactive: { color: 'default' }, expired: { color: 'warning' }, exhausted: { color: 'error' } }

// labelKeys are resolved at import time of i18n; StatusChip calls t(labelKey).
for (const [m, prefix] of [[MEMBERSHIP_STATUS, 'billing.membershipStatus'], [INVOICE_STATUS, 'billing.invoiceStatus'], [PAYMENT_STATUS, 'billing.paymentStatus'], [COUPON_STATUS, 'billing.couponStatus']]) {
  Object.keys(m).forEach((k) => (m[k].labelKey = `${prefix}.${k}`))
}

/** "per month", "every 3 months", "one-time". */
export function intervalLabel(t, plan) {
  if (!plan) return ''
  const unit = plan.billing_interval
  if (!unit || unit === 'one_time') return t('billing.interval.oneTime')
  const n = Number(plan.interval_count) || 1
  return n === 1 ? t(`billing.interval.per.${unit}`) : t(`billing.interval.every.${unit}`, { count: n })
}

/** Label for a feature-catalogue key (falls back to a humanised key). */
export function moduleLabel(t, key) {
  return t(`billing.modules.${key}`, { defaultValue: String(key).replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) })
}

/** Whole days from now until an ISO date (negative when past). */
export function daysUntil(iso) {
  if (!iso) return null
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000)
}

/** Coupon lifecycle state derived from its fields. */
export function couponState(c) {
  if (!c.is_active) return 'inactive'
  if (c.expires_at && new Date(c.expires_at) < new Date()) return 'expired'
  if (c.usage_limit && c.times_redeemed >= c.usage_limit) return 'exhausted'
  return 'active'
}

/** YYYY-MM-DD for a Date in local time. */
export function ymd(d) {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Round money to 2 decimals. */
export const money = (v) => Math.round((Number(v) || 0) * 100) / 100
