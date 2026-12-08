import { api, unwrap, unwrapList } from '../../api/client'

/** Messaging endpoints (docs/modules/communication.md). */
export const messagingApi = {
  contacts: (params) => api.get('/messaging/contacts', { params }).then(unwrapList),
  conversations: (params) => api.get('/conversations', { params }).then(unwrapList),
  conversation: (id) => api.get(`/conversations/${id}`).then(unwrap),
  startDirect: (user_id) => api.post('/conversations', { user_id }).then(unwrap),
  createGroup: (data) => api.post('/conversations/group', data).then(unwrap),
  rename: (id, title) => api.patch(`/conversations/${id}`, { title }).then(unwrap),
  addParticipants: (id, user_ids) => api.post(`/conversations/${id}/participants`, { user_ids }).then(unwrap),
  removeParticipant: (id, userId) => api.delete(`/conversations/${id}/participants/${userId}`).then(unwrap),
  mute: (id, muted) => api.post(`/conversations/${id}/mute`, { muted }).then(unwrap),
  markRead: (id, message_id) => api.post(`/conversations/${id}/read`, { message_id }).then(unwrap),
  /** Returns `{ data: messages (newest first), meta }`. */
  messages: (id, params, config) => api.get(`/conversations/${id}/messages`, { params, ...config }).then(unwrapList),
  /** multipart: body + attachments[]; supports upload progress. */
  send: (id, { body, files = [] }, onProgress) => {
    const form = new FormData()
    if (body) form.append('body', body)
    files.forEach((f) => form.append('attachments[]', f))
    return api
      .post(`/conversations/${id}/messages`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => onProgress && e.total && onProgress(Math.round((e.loaded / e.total) * 100)),
      })
      .then(unwrap)
  },
  edit: (id, body) => api.put(`/messages/${id}`, { body }).then(unwrap),
  remove: (id) => api.delete(`/messages/${id}`).then(unwrap),
  unreadCount: () => api.get('/messages/unread-count').then(unwrap),
}
