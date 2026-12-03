import { api, unwrap, unwrapList } from './client'
import { containsFile, toFormData } from '../utils/files'

/**
 * Generic REST resource factory for Laravel apiResource endpoints.
 *
 * @example
 * const gymsApi = createResource('/admin/gyms')
 * gymsApi.list({ search: 'x', sort: '-created_at', page: 1, per_page: 20, filter: { status: 'active' } }) // → { data, meta }
 * gymsApi.get(5)                 // → gym object (envelope unwrapped)
 * gymsApi.create({ name, logo }) // → created object; sent as multipart if any File/Blob is present
 * gymsApi.update(5, data)        // → PUT (or POST + _method=PUT when files are present)
 * gymsApi.remove(5)              // → DELETE
 * gymsApi.restore(5)             // → POST /admin/gyms/5/restore
 * gymsApi.action(5, 'suspend', { reason })   // → POST /admin/gyms/5/suspend
 * gymsApi.collectionAction('bulk-delete', { ids: [1, 2] }) // → POST /admin/gyms/bulk-delete
 *
 * @param {string} basePath e.g. '/admin/gyms'
 * @param {{ updateMethod?: 'put'|'patch' }} [options]
 */
export function createResource(basePath, options = {}) {
  const base = basePath.replace(/\/+$/, '')
  const updateMethod = options.updateMethod || 'put'

  const body = (data, method) => {
    if (!containsFile(data)) return { data, method }
    const form = toFormData(data)
    if (method !== 'post') form.append('_method', method.toUpperCase())
    return { data: form, method: 'post' }
  }

  return {
    basePath: base,
    /** Paginated list → `{ data: rows[], meta }`. */
    list: (params = {}, config = {}) => api.get(base, { params, ...config }).then(unwrapList),
    /** Single record (unwrapped). */
    get: (id, params = {}, config = {}) => api.get(`${base}/${id}`, { params, ...config }).then(unwrap),
    create: (data, config = {}) => {
      const b = body(data, 'post')
      return api.post(base, b.data, config).then(unwrap)
    },
    update: (id, data, config = {}) => {
      const b = body(data, updateMethod)
      return api.request({ url: `${base}/${id}`, method: b.method, data: b.data, ...config }).then(unwrap)
    },
    remove: (id, config = {}) => api.delete(`${base}/${id}`, config).then(unwrap),
    restore: (id, config = {}) => api.post(`${base}/${id}/restore`, null, config).then(unwrap),
    /** POST to a member action route, e.g. action(id, 'suspend'). */
    action: (id, name, data = null, config = {}) => {
      const b = body(data, 'post')
      return api.post(`${base}/${id}/${name}`, b.data, config).then(unwrap)
    },
    /** POST to a collection action route, e.g. collectionAction('bulk-delete', { ids }). */
    collectionAction: (name, data = null, config = {}) => api.post(`${base}/${name}`, data, config).then(unwrap),
  }
}
