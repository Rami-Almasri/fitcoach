import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Billing API (gym → player layer). Shapes: docs/modules/billing.md. */

export const plansApi = {
  ...createResource('/admin/membership-plans'),
  reorder: (ids) => api.post('/admin/membership-plans/reorder', { ids }).then(unwrap),
}

export const membershipsApi = {
  ...createResource('/admin/memberships'),
  /** action: change-plan | pause | resume | cancel | renew | extend */
  transition: (id, action, payload = {}) => api.post(`/admin/memberships/${id}/${action}`, payload).then(unwrap),
}

export const paymentsApi = {
  ...createResource('/admin/payments'),
  refund: (id, payload) => api.post(`/admin/payments/${id}/refund`, payload).then(unwrap),
  exportCsv: (params) => api.get('/admin/reports/payments/export', { params, responseType: 'blob', timeout: 120000 }),
}

export const invoicesApi = {
  ...createResource('/admin/invoices'),
  /** action: finalize | void | uncollectible */
  transition: (id, action) => api.post(`/admin/invoices/${id}/${action}`).then(unwrap),
  recordPayment: (id, payload, idempotencyKey) =>
    api.post(`/admin/invoices/${id}/payments`, payload, { headers: { 'Idempotency-Key': idempotencyKey } }).then(unwrap),
}

export const couponsApi = createResource('/admin/coupons')

export const couponValidateApi = (payload) => api.post('/coupons/validate', payload).then(unwrap)

export const reportsApi = {
  revenue: (params) => api.get('/admin/reports/revenue', { params }).then(unwrap),
  memberships: (params) => api.get('/admin/reports/memberships', { params }).then(unwrap),
}

export const playerBillingApi = {
  membership: () => api.get('/player/membership').then(unwrap),
  cancel: () => api.post('/player/membership/cancel').then(unwrap),
  checkout: (payload) => api.post('/player/checkout', payload).then(unwrap),
  invoices: (params) => api.get('/player/invoices', { params }).then(unwrapList),
  invoice: (id) => api.get(`/player/invoices/${id}`).then(unwrap),
}

/** Player list for async selects (admin portal). */
export const playerOptions = (search, { signal } = {}) => api.get('/admin/players', { params: { search, per_page: 20 }, signal }).then(unwrapList)

/**
 * Opens a print-ready invoice: the HTML is fetched with the bearer token (the endpoint is authenticated),
 * turned into a blob URL and opened in a new tab. The tab is opened synchronously to dodge popup blockers.
 * @param {'admin'|'player'} portal
 */
export async function openInvoicePrint(id, portal = 'admin') {
  const win = window.open('', '_blank')
  try {
    const res = await api.get(`/${portal}/invoices/${id}/print`, { responseType: 'blob', headers: { Accept: 'text/html' } })
    const url = URL.createObjectURL(new Blob([res.data], { type: 'text/html' }))
    if (win) win.location.href = url
    else window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (err) {
    if (win) win.close()
    throw err
  }
}

/** RFC 4122 v4 uuid (Idempotency-Key). */
export function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Saves a blob axios response as a download. */
export function saveBlob(response, fallbackName) {
  const cd = response?.headers?.['content-disposition'] || ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd)
  const name = match ? decodeURIComponent(match[1]) : fallbackName
  const url = URL.createObjectURL(response.data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
