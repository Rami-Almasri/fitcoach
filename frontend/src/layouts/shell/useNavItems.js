import { useMemo } from 'react'
import { useCanFn, useFeatureFn } from '../../app/AuthProvider'
import { isRouteRegistered } from '../../routes/registry'

/**
 * Filters a nav config by route registration, permission and feature flags; drops empty groups.
 * @param {{ titleKey: string, items: object[] }[]} nav
 */
export default function useNavItems(nav) {
  const can = useCanFn()
  const featureOn = useFeatureFn()
  return useMemo(
    () =>
      nav
        .map((g) => ({ ...g, items: g.items.filter((i) => isRouteRegistered(i.path) && can(i.permission) && featureOn(i.feature)) }))
        .filter((g) => g.items.length > 0),
    [nav, can, featureOn],
  )
}

/** Active check: portal roots match exactly, other items match their subtree. */
export function isNavActive(itemPath, pathname) {
  const root = itemPath.split('/').filter(Boolean).length === 1
  if (root) return pathname === itemPath || pathname === `${itemPath}/`
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`)
}
