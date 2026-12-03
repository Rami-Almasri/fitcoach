import { api, unwrap } from './client'

/** Endpoints used by the app shell & dashboards. */
export const shellApi = {
  /** → `{ count }` or a bare number depending on backend; normalised to a number. */
  unreadNotifications: () =>
    api.get('/notifications/unread-count', { skipAuthRedirect: false }).then((r) => {
      const d = unwrap(r)
      if (typeof d === 'number') return d
      return Number(d?.count ?? d?.unread ?? d?.unread_count ?? 0) || 0
    }),
  /** portal: 'admin' | 'coach' | 'player' */
  dashboard: (portal) => api.get(`/${portal}/dashboard`).then(unwrap),
}
