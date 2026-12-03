import { api, unwrap, unwrapList } from './client'
import { containsFile, toFormData } from '../utils/files'

/**
 * Auth & account endpoints. All functions return unwrapped `data` unless noted.
 */
export const authApi = {
  /** → `{ token, user }` */
  login: ({ email, password, remember = false }) => api.post('/auth/login', { email, password, remember }).then(unwrap),
  logout: () => api.post('/auth/logout', null, { skipAuthRedirect: true }).then(unwrap),
  /** → user */
  me: () => api.get('/auth/me').then(unwrap),
  forgotPassword: ({ email }) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  /** → `{ token?, user? }` depending on backend (email verification may be required). */
  register: (payload) => api.post('/auth/register', payload).then(unwrap),
  /** PUT /auth/profile — multipart automatically when an avatar File is present. */
  updateProfile: (data) => {
    if (containsFile(data)) {
      const form = toFormData(data)
      form.append('_method', 'PUT')
      return api.post('/auth/profile', form).then(unwrap)
    }
    return api.put('/auth/profile', data).then(unwrap)
  },
  changePassword: (payload) => api.put('/auth/password', payload).then((r) => r.data),
  /** → `{ data: sessions[], meta }` — each session `{ id, name, ip_address, user_agent, last_used_at, is_current }` */
  sessions: (params = {}) => api.get('/auth/sessions', { params }).then(unwrapList),
  revokeSession: (id) => api.delete(`/auth/sessions/${id}`).then((r) => r.data),
  revokeOtherSessions: () => api.delete('/auth/sessions').then((r) => r.data),
}

/** Public, unauthenticated endpoints. */
export const publicApi = {
  /** GET /public/bootstrap?gym=<slug> → `{ gym, locales, default_locale, features, registration_enabled }` */
  bootstrap: (gym) => api.get('/public/bootstrap', { params: { gym: gym || undefined } }).then(unwrap),
}
