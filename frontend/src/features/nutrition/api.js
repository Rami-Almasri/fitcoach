import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Nutrition endpoints (docs/modules/nutrition.md). */
export const foodsApi = {
  search: (params, config) => api.get('/foods', { params, ...config }).then(unwrapList),
  get: (id) => api.get(`/foods/${id}`).then(unwrap),
  categories: () => api.get('/food-categories', { params: { per_page: 100 } }).then(unwrapList),
  units: () => api.get('/serving-units', { params: { per_page: 100 } }).then(unwrapList),
}

export const adminFoodsApi = {
  ...createResource('/admin/foods'),
}
export const adminCategoriesApi = createResource('/admin/food-categories')
export const adminUnitsApi = createResource('/admin/serving-units')

export const playerNutritionApi = {
  today: (date) => api.get('/player/nutrition/today', { params: { date } }).then(unwrap),
  summary: (params) => api.get('/player/nutrition/summary', { params }).then(unwrap),
  addLog: (data) => api.post('/player/nutrition/logs', data).then(unwrap),
  updateLog: (id, data) => api.put(`/player/nutrition/logs/${id}`, data).then(unwrap),
  removeLog: (id) => api.delete(`/player/nutrition/logs/${id}`).then(unwrap),
  addWater: (data) => api.post('/player/nutrition/water', data).then(unwrap),
  removeWater: (id) => api.delete(`/player/nutrition/water/${id}`).then(unwrap),
  mealPlans: () => api.get('/player/meal-plans').then(unwrapList),
}

export const mealPlansApi = {
  ...createResource('/coach/meal-plans'),
  duplicate: (id, name) => api.post(`/coach/meal-plans/${id}/duplicate`, name ? { name } : {}).then(unwrap),
  assign: (id, data) => api.post(`/coach/meal-plans/${id}/assign`, data).then(unwrap),
  assignments: (id) => api.get(`/coach/meal-plans/${id}/assignments`).then(unwrapList),
  unassign: (assignmentId) => api.delete(`/coach/meal-plan-assignments/${assignmentId}`).then(unwrap),
}

export const coachPlayerNutritionApi = {
  targets: (playerId) => api.get(`/coach/players/${playerId}/nutrition-targets`).then((r) => ({ data: r.data?.data || [], current: r.data?.meta?.current || null })),
  setTarget: (playerId, data) => api.post(`/coach/players/${playerId}/nutrition-targets`, data).then(unwrap),
  day: (playerId, date) => api.get(`/coach/players/${playerId}/nutrition/day`, { params: { date } }).then(unwrap),
  summary: (playerId, params) => api.get(`/coach/players/${playerId}/nutrition/summary`, { params }).then(unwrap),
  mealPlans: (playerId) => api.get(`/coach/players/${playerId}/meal-plans`).then(unwrapList),
}
