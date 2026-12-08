import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Player training endpoints (see docs/modules/training.md). */
export const playerTrainingApi = {
  today: () => api.get('/player/today').then(unwrap),
  schedule: (params) => api.get('/player/schedule', { params }).then(unwrap),
  history: (params) => api.get('/player/history', { params }).then(unwrapList),
  scheduled: (id) => api.get(`/player/scheduled-workouts/${id}`).then(unwrap),
  skipScheduled: (id, data) => api.post(`/player/scheduled-workouts/${id}/skip`, data).then(unwrap),
  logs: (params) => api.get('/player/workout-logs', { params }).then(unwrapList),
  log: (id) => api.get(`/player/workout-logs/${id}`).then(unwrap),
  start: (data) => api.post('/player/workout-logs', data).then(unwrap),
  upsertSet: (logId, data) => api.put(`/player/workout-logs/${logId}/sets`, data).then(unwrap),
  deleteSet: (logId, setId) => api.delete(`/player/workout-logs/${logId}/sets/${setId}`).then(unwrap),
  skipExercise: (logId, exerciseLogId) => api.post(`/player/workout-logs/${logId}/exercises/${exerciseLogId}/skip`).then(unwrap),
  substitute: (logId, exerciseLogId, exerciseId) =>
    api.post(`/player/workout-logs/${logId}/exercises/${exerciseLogId}/substitute`, { exercise_id: exerciseId }).then(unwrap),
  complete: (logId, data) => api.post(`/player/workout-logs/${logId}/complete`, data).then((r) => ({ log: unwrap(r), meta: r.data?.meta || {} })),
  abandon: (logId) => api.post(`/player/workout-logs/${logId}/abandon`).then(unwrap),
  exerciseHistory: (exerciseId, params) => api.get(`/player/exercises/${exerciseId}/history`, { params }).then(unwrap),
  personalRecords: (params) => api.get('/player/personal-records', { params }).then(unwrapList),
  volume: (params) => api.get('/player/stats/volume', { params }).then(unwrap),
  summary: () => api.get('/player/stats/training-summary').then(unwrap),
  compliance: () => api.get('/player/stats/compliance').then(unwrap),
  recovery: () => api.get('/player/recovery/muscles').then(unwrap),
}

/** Exercise library reads (used by pickers). */
export const exercisesApi = createResource('/exercises')
export const exerciseFilters = () => api.get('/exercise-filters').then(unwrap)

/** Coach endpoints. Admin mounts use the admin prefix. */
export const coachWorkoutsApi = createResource('/coach/workouts')
export const adminTemplatesApi = createResource('/admin/workout-templates')
export const coachProgramsApi = createResource('/coach/programs')
export const adminProgramsApi = createResource('/admin/programs')

export const coachTrainingApi = {
  playerTraining: (playerId) => api.get(`/coach/players/${playerId}/training`).then(unwrap),
  playerAssignments: (playerId) => api.get(`/coach/players/${playerId}/assignments`).then(unwrap),
  playerLogs: (playerId, params) => api.get(`/coach/players/${playerId}/workout-logs`, { params }).then(unwrapList),
  playerLog: (playerId, logId) => api.get(`/coach/players/${playerId}/workout-logs/${logId}`).then(unwrap),
  assignmentAction: (id, action, data) => api.post(`/coach/assignments/${id}/${action}`, data).then(unwrap),
  reschedule: (id, scheduledDate) => api.patch(`/coach/scheduled-workouts/${id}/reschedule`, { date: scheduledDate }).then(unwrap),
  suggestions: (params) => api.get('/coach/progression-suggestions', { params }).then(unwrapList),
  suggestionAction: (id, action) => api.post(`/coach/progression-suggestions/${id}/${action}`).then(unwrap),
  compliance: () => api.get('/coach/training/compliance').then(unwrap),
}

/** Loggable set fields per exercise tracking type (mirrors backend TrackingFields::LOG). */
export const TRACKING_FIELDS = {
  weight_reps: ['weight_kg', 'reps', 'rpe'],
  reps: ['reps', 'rpe'],
  time: ['duration_seconds'],
  distance: ['distance_m'],
  distance_time: ['distance_m', 'duration_seconds'],
  weight_time: ['weight_kg', 'duration_seconds'],
}

export const tracksWeight = (type) => type === 'weight_reps' || type === 'weight_time'
