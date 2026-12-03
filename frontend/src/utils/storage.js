/**
 * Safe localStorage helpers. Every access is wrapped in try/catch because storage
 * can be unavailable (private mode, blocked site data, embedded previews).
 */
export const STORAGE_KEYS = {
  token: 'fc_token',
  gymId: 'fc_gym_id',
  locale: 'fc_locale',
  themeMode: 'fc_theme_mode',
  sidebarCollapsed: 'fc_sidebar_collapsed',
  lastPortal: 'fc_last_portal',
  gymSlug: 'fc_gym_slug',
}

/** @param {string} key @param {string|null} [fallback] */
export function storageGet(key, fallback = null) {
  try {
    const v = window.localStorage.getItem(key)
    return v === null ? fallback : v
  } catch {
    return fallback
  }
}

/** @param {string} key @param {string|null|undefined} value — null/undefined/'' removes the key */
export function storageSet(key, value) {
  try {
    if (value === null || value === undefined || value === '') window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, String(value))
  } catch {
    /* storage unavailable — ignore */
  }
}

export function storageRemove(key) {
  storageSet(key, null)
}
