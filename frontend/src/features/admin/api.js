import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Admin module API (see docs/modules/admin.md). */
export const gymsApi = {
  ...createResource('/admin/gyms'),
  uploadMedia: (id, type, file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/admin/gyms/${id}/media/${type}`, form).then(unwrap)
  },
  deleteMedia: (id, type) => api.delete(`/admin/gyms/${id}/media/${type}`).then(unwrap),
  features: (id) => api.get(`/admin/gyms/${id}/features`).then(unwrap),
  updateFeatures: (id, features) => api.put(`/admin/gyms/${id}/features`, { features }).then(unwrap),
}

export const myGymApi = {
  get: () => api.get('/admin/my-gym').then(unwrap),
  update: (data) => api.put('/admin/my-gym', data).then(unwrap),
  onboarding: () => api.get('/admin/my-gym/onboarding').then(unwrap),
  uploadMedia: (_id, type, file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/admin/my-gym/media/${type}`, form).then(unwrap)
  },
  deleteMedia: (_id, type) => api.delete(`/admin/my-gym/media/${type}`).then(unwrap),
}

export const dashboardApi = { get: () => api.get('/admin/dashboard').then(unwrap) }

export const coachesApi = {
  ...createResource('/admin/coaches'),
  players: (id, params, config) => api.get(`/admin/coaches/${id}/players`, { params, ...config }).then(unwrapList),
}

/** Players resource for a portal ('admin' | 'coach'). Same shape on both. */
export function playersApiFor(portal = 'admin') {
  const base = `/${portal}/players`
  const res = createResource(base)
  return {
    ...res,
    portal,
    assignCoach: (id, coach_id, force = false) => api.put(`${base}/${id}/coach`, { coach_id, force }).then(unwrap),
    activity: (id, params, config) => api.get(`${base}/${id}/activity`, { params, ...config }).then(unwrapList),
    goals: createGoalsApi(base),
    notes: createNotesApi(),
    bulk: (payload) => api.post('/admin/players/bulk', payload).then(unwrap),
    importCsv: (form) => api.post('/admin/players/import', form).then(unwrap),
    importStatus: (uuid) => api.get(`/admin/players/import/${uuid}`).then(unwrap),
    template: () => api.get('/admin/players/import/template', { responseType: 'blob' }),
    exportCsv: (params) => api.get('/admin/players/export', { params, responseType: 'blob', timeout: 120000 }),
  }
}

function createGoalsApi(base) {
  return {
    list: (pid) => api.get(`${base}/${pid}/goals`, { params: { per_page: 100 } }).then(unwrapList),
    create: (pid, data) => api.post(`${base}/${pid}/goals`, data).then(unwrap),
    update: (pid, id, data) => api.put(`${base}/${pid}/goals/${id}`, data).then(unwrap),
    remove: (pid, id) => api.delete(`${base}/${pid}/goals/${id}`).then(unwrap),
  }
}

function createNotesApi() {
  const base = '/coach/players'
  return {
    list: (pid, params) => api.get(`${base}/${pid}/notes`, { params }).then(unwrapList),
    create: (pid, data) => api.post(`${base}/${pid}/notes`, data).then(unwrap),
    update: (pid, id, data) => api.put(`${base}/${pid}/notes/${id}`, data).then(unwrap),
    remove: (pid, id) => api.delete(`${base}/${pid}/notes/${id}`).then(unwrap),
  }
}

export const playersApi = playersApiFor('admin')
export const coachPlayersApi = playersApiFor('coach')

export const usersApi = {
  ...createResource('/admin/users'),
  setRoles: (id, roles) => api.put(`/admin/users/${id}/roles`, { roles }).then(unwrap),
}

export const rolesApi = createResource('/admin/roles')
export const roleTemplatesApi = createResource('/admin/role-templates')
export const permissionsApi = { list: () => api.get('/admin/permissions').then(unwrap) }

export const settingsApi = {
  get: (group) => api.get('/admin/settings', { params: { group } }).then(unwrap),
  update: (values) => api.put('/admin/settings', { values }).then(unwrap),
  reset: (keys) => api.post('/admin/settings/reset', { keys }).then(unwrap),
}

export const lookupsAdminApi = {
  training_goals: { ...createResource('/admin/training-goals'), reorder: (ids) => api.post('/admin/training-goals/reorder', { ids }).then(unwrap) },
  experience_levels: { ...createResource('/admin/experience-levels'), reorder: (ids) => api.post('/admin/experience-levels/reorder', { ids }).then(unwrap) },
}

export const lookupsApi = {
  get: (types = 'experience_levels,training_goals,languages') => api.get('/lookups', { params: { types } }).then(unwrap),
}

export const customFieldsApi = {
  ...createResource('/admin/custom-fields'),
  reorder: (ids) => api.post('/admin/custom-fields/reorder', { ids }).then(unwrap),
  definitions: (entity) => api.get(`/admin/custom-fields/definitions/${entity}`).then(unwrap),
}

export const featuresApi = {
  list: () => api.get('/admin/features', { params: { per_page: 100 } }).then(unwrap),
  update: (id, data) => api.put(`/admin/features/${id}`, data).then(unwrap),
}

export const auditApi = createResource('/admin/audit-logs')
export const systemApi = { health: () => api.get('/admin/system/health').then(unwrap) }

/** Saves a blob axios response as a file. */
export function saveBlobResponse(response, fallbackName) {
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
