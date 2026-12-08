import { api, unwrap, unwrapList } from '../../../api/client'
import { createResource } from '../../../api/resource'

/**
 * Exercise library API (module M03). Read endpoints come in two flavours:
 *  - authenticated (`/exercises`, `/body-map`, …) for every portal
 *  - public (`/public/exercises`, …) with the tenant passed as `?gym=<slug>`
 * `libraryApi(publicGym)` returns the right set; pass `undefined` for authenticated calls.
 */
export function libraryApi({ isPublic = false, gym = null } = {}) {
  const base = isPublic ? '/public' : ''
  const extra = isPublic && gym ? { gym } : {}
  const get = (path, params = {}, config = {}) => api.get(`${base}${path}`, { params: { ...extra, ...params }, ...config })
  return {
    exercises: (params, config) => get('/exercises', params, config).then(unwrapList),
    exercise: (idOrSlug, config) => get(`/exercises/${encodeURIComponent(idOrSlug)}`, {}, config).then(unwrap),
    filters: (config) => get('/exercise-filters', {}, config).then(unwrap),
    bodyMap: (view, config) => get('/body-map', { view }, config).then(unwrap),
    regionExercises: (idOrSlug, params, config) => get(`/body-map/regions/${encodeURIComponent(idOrSlug)}/exercises`, params, config).then(unwrapList),
    muscles: (params, config) => get('/muscles', params, config).then(unwrap),
    muscle: (idOrSlug, config) => get(`/muscles/${encodeURIComponent(idOrSlug)}`, {}, config).then(unwrap),
    equipment: (config) => get('/equipment', {}, config).then(unwrap),
    categories: (config) => get('/exercise-categories', {}, config).then(unwrap),
  }
}

/** Admin resources (permission-gated on the backend). */
const exercises = createResource('/admin/exercises')
export const adminExercisesApi = {
  ...exercises,
  duplicate: (id) => exercises.action(id, 'duplicate'),
  archive: (id) => exercises.action(id, 'archive'),
  unarchive: (id, status) => exercises.action(id, 'unarchive', status ? { status } : null),
  syncRelations: (id, relations) => api.put(`/admin/exercises/${id}/relations`, { relations }).then(unwrap),
  media: {
    list: (id) => api.get(`/admin/exercises/${id}/media`).then(unwrap),
    create: (id, data) => createResource(`/admin/exercises/${id}/media`).create(data),
    update: (id, mediaId, data) => createResource(`/admin/exercises/${id}/media`, { updateMethod: 'post' }).update(mediaId, data),
    remove: (id, mediaId) => api.delete(`/admin/exercises/${id}/media/${mediaId}`).then(unwrap),
    reorder: (id, ids) => api.post(`/admin/exercises/${id}/media/reorder`, { ids }).then(unwrap),
  },
}

const withReorder = (resource) => ({ ...resource, reorder: (ids) => resource.collectionAction('reorder', { ids }) })

export const muscleGroupsApi = withReorder(createResource('/admin/muscle-groups'))
export const bodyRegionsApi = {
  ...withReorder(createResource('/admin/body-regions')),
  syncMuscles: (id, muscleIds) => api.put(`/admin/body-regions/${id}/muscles`, { muscle_ids: muscleIds }).then(unwrap),
}
export const equipmentApi = withReorder(createResource('/admin/equipment'))
export const categoriesApi = withReorder(createResource('/admin/exercise-categories'))
export const movementPatternsApi = withReorder(createResource('/admin/movement-patterns'))

/** Read-only lookups for the authenticated admin (cached by react-query). */
export const authedLibrary = libraryApi()
export const movementPatternsList = () => api.get('/movement-patterns').then(unwrap)
