import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api, unwrap, unwrapList } from '../../../api/client'
import { useBootstrap } from '../../../app/BootstrapProvider'

/**
 * Public website API (M12). Every call carries the tenant as `?gym=<slug>` (bootstrap slug).
 * Content language follows `Accept-Language`, so query keys include the active language.
 */
export function siteApi(gym) {
  const withGym = (params = {}) => ({ params: { gym: gym || undefined, ...params } })
  const enc = encodeURIComponent
  return {
    navigation: () => api.get('/public/navigation', withGym()).then(unwrap),
    page: (slug, previewToken) => api.get(`/public/pages/${enc(slug)}`, withGym({ preview_token: previewToken || undefined })).then(unwrap),
    faqs: () => api.get('/public/faqs', withGym()).then(unwrap),
    posts: (params) => api.get('/public/blog/posts', withGym(params)).then(unwrapList),
    post: (slug) => api.get(`/public/blog/posts/${enc(slug)}`, withGym()).then(unwrap),
    blogCategories: () => api.get('/public/blog/categories', withGym()).then(unwrap),
    blogTags: () => api.get('/public/blog/tags', withGym()).then(unwrap),
    coaches: (params) => api.get('/public/coaches', withGym({ per_page: 48, ...params })).then(unwrapList),
    coach: (slug) => api.get(`/public/coaches/${enc(slug)}`, withGym()).then(unwrap),
    programs: (params) => api.get('/public/programs', withGym(params)).then(unwrapList),
    program: (slug) => api.get(`/public/programs/${enc(slug)}`, withGym()).then(unwrap),
    programReviews: (slug, params) => api.get(`/public/programs/${enc(slug)}/reviews`, withGym(params)).then(unwrapList),
    contact: (payload) => api.post('/public/contact', payload, withGym()).then((r) => r.data),
  }
}

/** Authenticated player purchase → `{ purchase, payment: { mode: free|gateway|manual, checkout_url?, reference?, instructions? } }`. */
export const purchaseProgram = (listingId) => api.post(`/player/marketplace/${listingId}/purchase`).then(unwrap)

/** 404/403 (unknown slug, disabled module) are treated as "not found" and never retried. */
export const isNotFound = (error) => error && [403, 404].includes(error.status)

/**
 * `useSiteQuery(['coach', slug], (api) => api.coach(slug))` — react-query bound to the public gym + language.
 * @returns {import('@tanstack/react-query').UseQueryResult & { api: ReturnType<typeof siteApi> }}
 */
export function useSiteQuery(key, fn, options = {}) {
  const { gymSlug } = useBootstrap()
  const { i18n } = useTranslation()
  const lang = i18n.resolvedLanguage || i18n.language
  const client = siteApi(gymSlug)
  return useQuery({
    queryKey: ['site', gymSlug || '', lang, ...key],
    queryFn: () => fn(client),
    staleTime: 60 * 1000,
    placeholderData: options.keepPrevious ? keepPreviousData : undefined,
    retry: (count, error) => !isNotFound(error) && count < 1,
    ...options,
  })
}

/** Site navigation, social links, contact info, modules and site meta (cached 5 min). */
export function useNavigation() {
  return useSiteQuery(['navigation'], (a) => a.navigation(), { staleTime: 5 * 60 * 1000 })
}

/** Public gym API client for mutations. */
export function useSiteApi() {
  const { gymSlug } = useBootstrap()
  return siteApi(gymSlug)
}
