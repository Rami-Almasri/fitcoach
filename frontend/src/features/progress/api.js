import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Progress & coach-tools endpoints (docs/modules/progress.md). `base` is `/player` or `/coach/players/{id}`. */
export const coachDashboardApi = {
  get: () => api.get('/coach/dashboard').then(unwrap),
  alerts: (params) => api.get('/coach/alerts', { params }).then((r) => ({ ...unwrapList(r), summary: r.data?.meta?.summary || r.data?.summary || null })),
}

export const measurementTypesApi = {
  lookup: () => api.get('/measurement-types').then(unwrap),
}
export const adminMeasurementTypesApi = {
  ...createResource('/admin/measurement-types'),
  reorder: (ids) => api.post('/admin/measurement-types/reorder', { ids }).then(unwrap),
}

export const measurementsApi = (base) => ({
  list: (params) => api.get(`${base}/measurements`, { params }).then(unwrapList),
  summary: () => api.get(`${base}/measurements/summary`).then(unwrap),
  series: (params) => api.get(`${base}/measurements/series`, { params }).then(unwrap),
  create: (data) => api.post(`${base}/measurements`, data).then(unwrap),
  update: (id, data) => api.put(`${base}/measurements/${id}`, data).then(unwrap),
  remove: (id) => api.delete(`${base}/measurements/${id}`).then(unwrap),
})

export const photosApi = (base) => ({
  key: base,
  list: (params) => api.get(`${base}/progress-photos`, { params }).then(unwrapList),
  compare: (params) => api.get(`${base}/progress-photos/compare`, { params }).then(unwrap),
  create: (form) => api.post(`${base}/progress-photos`, form).then(unwrap),
  update: (id, data) => api.patch(`${base}/progress-photos/${id}`, data).then(unwrap),
  remove: (id) => api.delete(`${base}/progress-photos/${id}`).then(unwrap),
})

export const goalsApi = {
  ...createResource('/player/goals'),
  achieve: (id) => api.post(`/player/goals/${id}/achieve`).then(unwrap),
}

export const checkInFormsApi = {
  ...createResource('/coach/check-in-forms'),
  duplicate: (id) => api.post(`/coach/check-in-forms/${id}/duplicate`).then(unwrap),
  assign: (id, data) => api.post(`/coach/check-in-forms/${id}/assign`, data).then(unwrap),
  assignments: (id, params) => api.get(`/coach/check-in-forms/${id}/assignments`, { params }).then(unwrapList),
  unassign: (assignmentId) => api.delete(`/coach/check-in-assignments/${assignmentId}`).then(unwrap),
}
export const coachCheckInsApi = {
  list: (params) => api.get('/coach/check-ins', { params }).then(unwrapList),
  get: (id) => api.get(`/coach/check-ins/${id}`).then(unwrap),
  review: (id, feedback) => api.post(`/coach/check-ins/${id}/review`, { feedback }).then(unwrap),
}
export const playerCheckInsApi = {
  list: (params) => api.get('/player/check-ins', { params }).then((r) => ({ ...unwrapList(r), streak: r.data?.meta?.streak ?? null })),
  get: (id) => api.get(`/player/check-ins/${id}`).then(unwrap),
  submit: (id, body) => api.post(`/player/check-ins/${id}/submit`, body).then(unwrap),
}
export const coachPlayersLookup = (search) => api.get('/coach/players', { params: { search, per_page: 20 } }).then(unwrapList)

export const coachHabitsApi = {
  ...createResource('/coach/habits'),
  assign: (id, data) => api.post(`/coach/habits/${id}/assign`, data).then(unwrap),
  unassign: (assignmentId) => api.delete(`/coach/habit-assignments/${assignmentId}`).then(unwrap),
}
export const playerHabitsApi = {
  today: () => api.get('/player/habits/today').then(unwrap),
  history: (params) => api.get('/player/habits/history', { params }).then(unwrap),
  log: (assignmentId, data) => api.post(`/player/habits/${assignmentId}/log`, data).then(unwrap),
}
export const coachPlayerHabitsApi = (playerId) => ({ history: (params) => api.get(`/coach/players/${playerId}/habits`, { params }).then(unwrap) })

export const recoveryApi = (base) => ({
  trend: (params) => api.get(`${base}/recovery/trend`, { params }).then(unwrap),
  metrics: (params) => api.get(`${base}/daily-metrics`, { params }).then(unwrap),
})
export const playerRecoveryApi = {
  ...recoveryApi('/player'),
  latest: () => api.get('/player/recovery', { params: { per_page: 1 } }).then(unwrapList),
  save: (data) => api.post('/player/recovery', data).then(unwrap),
  saveMetric: (data) => api.post('/player/daily-metrics', data).then(unwrap),
}

export const calendarApi = {
  feed: (portal, params) => api.get(`/${portal}/calendar`, { params }).then(unwrap),
  appointmentTypes: () => api.get('/appointment-types').then(unwrap),
  coachAppointment: (id) => api.get(`/coach/appointments/${id}`).then(unwrap),
  playerAppointment: (id) => api.get(`/player/appointments/${id}`).then(unwrap),
  createCoach: (data) => api.post('/coach/appointments', data).then(unwrap),
  createPlayer: (data) => api.post('/player/appointments', data).then(unwrap),
  setStatus: (id, status, reason) => api.patch(`/coach/appointments/${id}/status`, { status, reason }).then(unwrap),
  cancelPlayer: (id, reason) => api.post(`/player/appointments/${id}/cancel`, { reason }).then(unwrap),
}

export const adminClassesApi = {
  ...createResource('/admin/classes'),
  sessions: (id, params) => api.get(`/admin/classes/${id}/sessions`, { params }).then(unwrapList),
  addSession: (id, data) => api.post(`/admin/classes/${id}/sessions`, data).then(unwrap),
  generate: (id, data) => api.post(`/admin/classes/${id}/sessions/generate`, data).then(unwrap),
  updateSession: (sid, data) => api.patch(`/admin/class-sessions/${sid}`, data).then(unwrap),
  bookings: (sid, params) => api.get(`/admin/class-sessions/${sid}/bookings`, { params }).then(unwrapList),
  updateBooking: (bid, status) => api.patch(`/admin/class-bookings/${bid}`, { status }).then(unwrap),
}
export const playerClassesApi = {
  sessions: (params) => api.get('/player/classes/sessions', { params }).then(unwrapList),
  bookings: (params) => api.get('/player/classes/bookings', { params }).then(unwrapList),
  book: (sid) => api.post(`/player/classes/sessions/${sid}/book`).then(unwrap),
  cancel: (sid) => api.post(`/player/classes/sessions/${sid}/cancel`).then(unwrap),
}
export const coachesLookup = (search) => api.get('/admin/coaches', { params: { search, per_page: 20 } }).then(unwrapList)
