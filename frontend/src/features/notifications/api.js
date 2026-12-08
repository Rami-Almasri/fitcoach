import { api, unwrap, unwrapList } from '../../api/client'
import { createResource } from '../../api/resource'

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => ({ data: r.data?.data || [], meta: r.data?.meta || {} })),
  unreadCount: () => api.get('/notifications/unread-count').then(unwrap),
  read: (id) => api.post(`/notifications/${id}/read`).then(unwrap),
  readAll: () => api.post('/notifications/read-all').then(unwrap),
  remove: (id) => api.delete(`/notifications/${id}`).then(unwrap),
  preferences: () => api.get('/notifications/preferences').then(unwrap),
  savePreferences: (preferences) => api.put('/notifications/preferences', { preferences }).then(unwrap),
}

const templatesBase = createResource('/admin/notification-templates')
export const templatesApi = {
  ...templatesBase,
  events: () => api.get('/admin/notification-templates/events').then(unwrap),
  customize: (id) => api.post(`/admin/notification-templates/${id}/customize`).then(unwrap),
  reset: (id) => api.post(`/admin/notification-templates/${id}/reset`).then(unwrap),
  preview: (data) => api.post('/admin/notification-templates/preview', data).then(unwrap),
  all: (params) => api.get('/admin/notification-templates', { params: { per_page: 100, ...params } }).then(unwrapList),
}

export const announcementsApi = {
  ...createResource('/announcements'),
  send: (id) => api.post(`/announcements/${id}/send`).then(unwrap),
  recipientsCount: (id) => api.get(`/announcements/${id}/recipients-count`).then(unwrap),
}
