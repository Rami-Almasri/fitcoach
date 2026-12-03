import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { authApi } from '../api/auth'
import { gymContextStore, setUnauthorizedHandler, tokenStore } from '../api/client'
import { useBootstrap } from './BootstrapProvider'
import { setFormatContext } from '../utils/format'
import { STORAGE_KEYS, storageSet } from '../utils/storage'

/** Portals in landing-priority order. */
export const PORTALS = ['admin', 'coach', 'player']

const AuthContext = createContext(null)

/** Portals available to a user (from `user.portals`, falling back to `portal.*` permissions). */
export function portalsOf(user) {
  if (!user) return []
  const list = Array.isArray(user.portals) && user.portals.length
    ? user.portals
    : PORTALS.filter((p) => (user.permissions || []).includes(`portal.${p}`))
  const set = new Set(list)
  if (user.is_super_admin) set.add('admin')
  return PORTALS.filter((p) => set.has(p))
}

/** Landing path after login: first available portal (admin → coach → player). */
export function landingPathFor(user) {
  const p = portalsOf(user)[0]
  return p ? `/${p}` : '/account'
}

/**
 * Holds the session: `{ status: 'loading'|'authenticated'|'guest', user }`.
 * Restores the session from the stored token via `GET /auth/me` on mount.
 */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState(() => ({ status: tokenStore.get() ? 'loading' : 'guest', user: null }))
  const mounted = useRef(true)

  const clearSession = useCallback(() => {
    tokenStore.clear()
    gymContextStore.clear()
    queryClient.clear()
    if (mounted.current) setState({ status: 'guest', user: null })
  }, [queryClient])

  useEffect(() => {
    mounted.current = true
    setUnauthorizedHandler(() => clearSession())
    if (tokenStore.get()) {
      authApi
        .me()
        .then((user) => mounted.current && setState({ status: 'authenticated', user }))
        .catch((err) => {
          if (!mounted.current) return
          if (err?.status === 401) clearSession()
          else setState({ status: 'guest', user: null, error: err })
        })
    }
    return () => {
      mounted.current = false
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  // Push gym currency/timezone/units into the formatting context.
  useEffect(() => {
    const gym = state.user?.gym
    setFormatContext({ currency: gym?.currency, timezone: state.user?.timezone || gym?.timezone, units: gym?.units })
  }, [state.user])

  const login = useCallback(async (credentials) => {
    const { token, user } = await authApi.login(credentials)
    tokenStore.set(token)
    const fullUser = user || (await authApi.me())
    setState({ status: 'authenticated', user: fullUser })
    return fullUser
  }, [])

  /** Use after register/reset flows that return a token. */
  const loginWithToken = useCallback(async (token, user) => {
    tokenStore.set(token)
    const fullUser = user || (await authApi.me())
    setState({ status: 'authenticated', user: fullUser })
    return fullUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* token may already be invalid — still clear locally */
    }
    storageSet(STORAGE_KEYS.lastPortal, null)
    clearSession()
  }, [clearSession])

  const refreshUser = useCallback(async () => {
    const user = await authApi.me()
    setState({ status: 'authenticated', user })
    return user
  }, [])

  /** Optimistically merges fields into the current user (e.g. after a profile save). */
  const updateUser = useCallback((patch) => {
    setState((s) => (s.user ? { ...s, user: { ...s.user, ...(typeof patch === 'function' ? patch(s.user) : patch) } } : s))
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      isAuthenticated: state.status === 'authenticated',
      isLoading: state.status === 'loading',
      portals: portalsOf(state.user),
      login,
      loginWithToken,
      logout,
      refreshUser,
      updateUser,
    }),
    [state, login, loginWithToken, logout, refreshUser, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Session access: `{ user, status, isAuthenticated, isLoading, portals, login, loginWithToken, logout, refreshUser, updateUser }`.
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Pure permission check usable outside React. Arrays pass when ANY matches unless `all` is true. */
export function userCan(user, permission, { all = false } = {}) {
  if (!permission || (Array.isArray(permission) && permission.length === 0)) return true
  if (!user) return false
  if (user.is_super_admin) return true
  const perms = user.permissions || []
  const list = Array.isArray(permission) ? permission : [permission]
  return all ? list.every((p) => perms.includes(p)) : list.some((p) => perms.includes(p))
}

/**
 * `useCan('players.create')` → boolean. `useCan(['a', 'b'])` passes when the user has ANY;
 * `useCan(['a', 'b'], { all: true })` requires all. Super admins always pass.
 */
export function useCan(permission, options) {
  const { user } = useAuth()
  return userCan(user, permission, options)
}

/** Returns a checker function — handy when filtering lists: `const can = useCanFn(); items.filter(i => can(i.permission))`. */
export function useCanFn() {
  const { user } = useAuth()
  return useCallback((permission, options) => userCan(user, permission, options), [user])
}

/** Pure feature check: an explicit `false` disables; a missing key counts as enabled. */
export function featureEnabled(features, key) {
  if (!key) return true
  return !(features && features[key] === false)
}

/** Merged feature map: authenticated user's gym features, else public bootstrap features. */
export function useFeatures() {
  const { user } = useAuth()
  const { data } = useBootstrap()
  return user?.features || user?.gym?.features || data?.features || {}
}

/** `useFeature('nutrition')` → boolean (module enabled for the current gym). */
export function useFeature(key) {
  return featureEnabled(useFeatures(), key)
}

/** Returns a feature checker function for filtering lists. */
export function useFeatureFn() {
  const features = useFeatures()
  return useCallback((key) => featureEnabled(features, key), [features])
}

/**
 * Portal info for the current location (must be used inside the router):
 * `{ portals, current, hasPortal(p), landingPath, pathFor(p) }`.
 */
export function usePortal() {
  const { user } = useAuth()
  const location = useLocation()
  const portals = portalsOf(user)
  const seg = location.pathname.split('/')[1]
  const current = PORTALS.includes(seg) ? seg : null
  return {
    portals,
    current,
    hasPortal: (p) => portals.includes(p),
    landingPath: landingPathFor(user),
    pathFor: (p) => `/${p}`,
  }
}
