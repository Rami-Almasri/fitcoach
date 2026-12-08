import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

/** Staff challenge API for a portal ('admin' | 'coach'). */
export function challengesApiFor(portal = 'admin') {
  const base = `/${portal}/challenges`
  return {
    ...createResource(base),
    portal,
    invite: (id, playerIds) => api.post(`${base}/${id}/invite`, { player_ids: playerIds }).then(unwrap),
    setProgress: (id, data) => api.post(`${base}/${id}/progress`, data).then(unwrap),
    finalize: (id) => api.post(`${base}/${id}/finalize`).then(unwrap),
    removeParticipant: (id, playerId) => api.delete(`${base}/${id}/participants/${playerId}`).then(unwrap),
    /** Player search for invites (admin: all gym players, coach: own players). */
    searchPlayers: (search, config = {}) => api.get(`/${portal}/players`, { params: { search, per_page: 20 }, ...config }).then(unwrapList),
  }
}

export const playerGamificationApi = {
  summary: () => api.get('/player/gamification').then(unwrap),
  transactions: (params = {}) => api.get('/player/gamification/transactions', { params }).then(unwrapList),
  setPrivacy: (optIn) => api.put('/player/gamification/privacy', { leaderboard_opt_in: optIn }).then(unwrap),
  challenges: (params = {}) => api.get('/player/challenges', { params }).then(unwrapList),
  challenge: (id) => api.get(`/player/challenges/${id}`).then(unwrap),
  join: (id) => api.post(`/player/challenges/${id}/join`).then(unwrap),
  leave: (id) => api.post(`/player/challenges/${id}/leave`).then(unwrap),
}

export const leaderboardsApi = {
  get: (params = {}) => api.get('/leaderboards', { params }).then(unwrap),
  boards: () => api.get('/leaderboards/boards').then(unwrap),
}

export const badgesApi = createResource('/admin/badges')
export const levelsApi = createResource('/admin/levels')
export const pointRulesApi = createResource('/admin/point-rules')
export const leaderboardConfigApi = createResource('/admin/leaderboards')
