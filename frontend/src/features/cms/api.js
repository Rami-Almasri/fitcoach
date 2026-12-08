import { api, unwrap } from '../../api/client'
import { createResource } from '../../api/resource'

/** Admin CMS endpoints (M12). Permission `cms.manage`, feature `cms` (marketplace: feature `marketplace`). */
export const pagesApi = {
  ...createResource('/admin/cms/pages'),
  duplicate: (id) => api.post(`/admin/cms/pages/${id}/duplicate`).then(unwrap),
  preview: (id) => api.get(`/admin/cms/pages/${id}/preview`).then(unwrap),
  reorderSections: (id, ids) => api.post(`/admin/cms/pages/${id}/sections/reorder`, { ids }).then(unwrap),
}
export const sectionTypesApi = { list: () => api.get('/admin/cms/section-types').then(unwrap) }
export const postsApi = createResource('/admin/cms/blog/posts')
export const faqsApi = { ...createResource('/admin/cms/faqs'), reorder: (ids) => api.post('/admin/cms/faqs/reorder', { ids }).then(unwrap) }

const taxonomy = (path) => ({ ...createResource(path), reorder: (ids) => api.post(`${path}/reorder`, { ids }).then(unwrap) })
export const faqCategoriesApi = taxonomy('/admin/cms/faq-categories')
export const blogCategoriesApi = taxonomy('/admin/cms/blog-categories')
export const blogTagsApi = taxonomy('/admin/cms/blog-tags')

export const messagesApi = {
  ...createResource('/admin/cms/messages'),
  setStatus: (id, status) => api.patch(`/admin/cms/messages/${id}`, { status }).then(unwrap),
}

export const moderationApi = {
  listings: createResource('/admin/marketplace/listings'),
  reviews: createResource('/admin/marketplace/reviews'),
  moderateListing: (id, action, reason) => api.post(`/admin/marketplace/listings/${id}/moderate`, { action, reason: reason || undefined }).then(unwrap),
  moderateReview: (id, action, reason) => api.post(`/admin/marketplace/reviews/${id}/moderate`, { action, reason: reason || undefined }).then(unwrap),
}

/** Uploads a public file to the gym media library → `{ id, url, thumbnail_url, kind, … }`. */
export function uploadMedia(file, collection = 'cms') {
  const form = new FormData()
  form.append('file', file)
  form.append('collection', collection)
  return api.post('/media', form).then(unwrap)
}

/** Status chip colour maps. */
export const STATUS_MAP = {
  draft: { color: 'default', labelKey: 'cms.statuses.draft' },
  published: { color: 'success', labelKey: 'cms.statuses.published' },
  archived: { color: 'default', labelKey: 'cms.statuses.archived' },
  scheduled: { color: 'info', labelKey: 'cms.statuses.scheduled' },
  pending_review: { color: 'warning', labelKey: 'cms.statuses.pending_review' },
  rejected: { color: 'error', labelKey: 'cms.statuses.rejected' },
  pending: { color: 'warning', labelKey: 'cms.statuses.pending' },
  approved: { color: 'success', labelKey: 'cms.statuses.approved' },
  new: { color: 'primary', labelKey: 'cms.statuses.new' },
  read: { color: 'default', labelKey: 'cms.statuses.read' },
}

/** `{ en, ar }` translations → form value (fills missing locales). */
export const tr = (map, fallback = '') => ({ en: map?.en ?? fallback ?? '', ar: map?.ar ?? '' })

/** Strips empty locales so optional translatable fields can be cleared. */
export function cleanTr(value) {
  if (!value || typeof value !== 'object') return value || null
  const out = Object.fromEntries(Object.entries(value).filter(([, v]) => v !== '' && v != null))
  return Object.keys(out).length ? out : null
}

export const slugify = (s = '') =>
  s
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
