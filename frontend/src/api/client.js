import axios from 'axios'
import i18n from '../i18n'
import { STORAGE_KEYS, storageGet, storageRemove, storageSet } from '../utils/storage'
import { serializeParams } from './params'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, '')

/** Token helpers (localStorage `fc_token`). */
export const tokenStore = {
  get: () => storageGet(STORAGE_KEYS.token),
  set: (token) => storageSet(STORAGE_KEYS.token, token),
  clear: () => storageRemove(STORAGE_KEYS.token),
}

/** Super-admin "act inside gym" helpers (localStorage `fc_gym_id`, sent as X-Gym-Id). */
export const gymContextStore = {
  get: () => storageGet(STORAGE_KEYS.gymId),
  set: (id) => storageSet(STORAGE_KEYS.gymId, id),
  clear: () => storageRemove(STORAGE_KEYS.gymId),
}

/**
 * Normalised API error. Every rejected request from `api` is an ApiError:
 * `{ status, message, errors, data }` — `errors` is the Laravel 422 field map `{ field: [msg] }`.
 */
export class ApiError extends Error {
  constructor({ status = 0, message = '', errors = {}, data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors || {}
    this.data = data
  }
}

let unauthorizedHandler = null

/** Registered by AuthProvider: called on any 401 (except the login request itself). */
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

/** The shared axios instance. Use it directly or via api/<domain>.js modules. */
export const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  paramsSerializer: { serialize: serializeParams },
  timeout: 30000,
})

// Portfolio demo build: answer every request from recorded fixtures (no backend). Tree-shaken otherwise.
if (import.meta.env.VITE_DEMO === '1') {
  api.defaults.adapter = async (config) => (await import('../demo/demoAdapter')).demoAdapter(config)
}

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = i18n.resolvedLanguage || i18n.language || 'en'
  const gymId = gymContextStore.get()
  if (gymId) config.headers['X-Gym-Id'] = gymId
  return config
})

function fallbackMessage(status) {
  if (!status) return i18n.t('errors.network')
  if (status === 401) return i18n.t('errors.unauthenticated')
  if (status === 403) return i18n.t('errors.forbidden')
  if (status === 404) return i18n.t('errors.notFound')
  if (status === 419 || status === 429) return i18n.t('errors.tooManyRequests')
  if (status === 422) return i18n.t('errors.validation')
  if (status >= 500) return i18n.t('errors.server')
  return i18n.t('errors.generic')
}

/** Converts any axios error into an ApiError. */
export function normalizeError(error) {
  if (error instanceof ApiError) return error
  if (axios.isCancel(error)) return new ApiError({ status: 0, message: 'cancelled', data: { cancelled: true } })
  const res = error?.response
  const status = res?.status ?? 0
  const body = res?.data && typeof res.data === 'object' ? res.data : null
  return new ApiError({
    status,
    message: (body && typeof body.message === 'string' && body.message) || fallbackMessage(status),
    errors: body?.errors && typeof body.errors === 'object' ? body.errors : {},
    data: body,
  })
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeError(error)
    const url = error?.config?.url || ''
    const isLogin = /\/auth\/login\/?$/.test(url)
    if (normalized.status === 401 && !isLogin && !error?.config?.skipAuthRedirect) {
      tokenStore.clear()
      if (unauthorizedHandler) unauthorizedHandler()
      else {
        const login = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/login`
        if (!window.location.pathname.startsWith(login)) window.location.assign(login)
      }
    }
    return Promise.reject(normalized)
  },
)

/** Unwraps `{ success, data }` envelopes → `data`. */
export const unwrap = (response) => (response?.data && 'data' in response.data ? response.data.data : response?.data)

/** Keeps the paginated envelope → `{ data: rows, meta }`. */
export const unwrapList = (response) => ({
  data: Array.isArray(response?.data?.data) ? response.data.data : [],
  meta: response?.data?.meta || null,
})
