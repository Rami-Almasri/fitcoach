import { createContext, useContext, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { publicApi } from '../api/auth'
import { STORAGE_KEYS, storageGet, storageSet } from '../utils/storage'

const BootstrapContext = createContext({ data: null, isLoading: false, gymSlug: null })

/** Resolves the gym slug: ?gym= query param (persisted) → localStorage → VITE_GYM_SLUG. */
function resolveGymSlug() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('gym')
    if (fromUrl) {
      storageSet(STORAGE_KEYS.gymSlug, fromUrl)
      return fromUrl
    }
  } catch {
    /* ignore */
  }
  return storageGet(STORAGE_KEYS.gymSlug) || import.meta.env.VITE_GYM_SLUG || null
}

/**
 * Loads `GET /public/bootstrap` once (branding, locales, features, registration flag)
 * for guests and public pages. Failure is non-fatal: defaults are used.
 */
export function BootstrapProvider({ children }) {
  const gymSlug = useMemo(resolveGymSlug, [])
  const query = useQuery({
    queryKey: ['public', 'bootstrap', gymSlug],
    queryFn: () => publicApi.bootstrap(gymSlug),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  })
  const value = useMemo(
    () => ({ data: query.data || null, isLoading: query.isLoading, isError: query.isError, gymSlug }),
    [query.data, query.isLoading, query.isError, gymSlug],
  )
  return <BootstrapContext.Provider value={value}>{children}</BootstrapContext.Provider>
}

/** `{ data: { gym, locales, default_locale, features, registration_enabled } | null, isLoading, isError, gymSlug }` */
export function useBootstrap() {
  return useContext(BootstrapContext)
}
