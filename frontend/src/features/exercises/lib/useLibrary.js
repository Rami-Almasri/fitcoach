import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBootstrap } from '../../../app/BootstrapProvider'
import { libraryApi } from './api'

const PORTALS = ['admin', 'coach', 'player']

/**
 * Resolves the library context from the URL: portal pages use authenticated endpoints, everything else is public
 * (tenant from the bootstrap gym slug).
 * @returns {{ portal: 'admin'|'coach'|'player'|null, isPublic: boolean, gym: string|null, api: ReturnType<typeof libraryApi>,
 *   keyBase: unknown[], basePath: string, explorerPath: string }}
 */
export default function useLibrary() {
  const { pathname } = useLocation()
  const { gymSlug } = useBootstrap()
  const { i18n } = useTranslation()
  const lang = i18n.resolvedLanguage || i18n.language
  const seg = pathname.split('/')[1]
  const portal = PORTALS.includes(seg) ? seg : null
  const isPublic = !portal
  return useMemo(() => {
    const gym = isPublic ? gymSlug || null : null
    return {
      portal,
      isPublic,
      gym,
      api: libraryApi({ isPublic, gym }),
      keyBase: ['exlib', isPublic ? `public:${gym || ''}` : 'auth', lang],
      basePath: portal ? `/${portal}/exercises` : '/exercises',
      explorerPath: portal === 'player' ? '/player/muscle-map' : portal === 'coach' ? '/coach/exercises/muscles' : portal ? null : '/muscles',
    }
  }, [portal, isPublic, gymSlug, lang])
}
