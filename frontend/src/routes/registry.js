import { matchPath } from 'react-router-dom'
import adminRoutes from './adminRoutes'
import coachRoutes from './coachRoutes'
import playerRoutes from './playerRoutes'
import publicRoutes from './publicRoutes'

/** Portal base paths → route tables. */
export const ROUTE_TABLES = { admin: adminRoutes, coach: coachRoutes, player: playerRoutes }

function join(base, path) {
  if (!path) return base || '/'
  if (path.startsWith('/')) return path
  return `${base === '/' ? '' : base}/${path}`.replace(/\/+/g, '/')
}

function collect(base, entries, out) {
  entries.forEach((r) => {
    const full = r.index ? base : join(base, r.path)
    if (r.index || r.path) out.push({ path: full, permission: r.permission, feature: r.feature })
    if (r.children) collect(full, r.children, out)
  })
  return out
}

/** Every registered full path, e.g. '/admin', '/admin/gyms', '/admin/gyms/:id'. */
export const REGISTERED_ROUTES = [
  ...collect('/admin', adminRoutes, []),
  ...collect('/coach', coachRoutes, []),
  ...collect('/player', playerRoutes, []),
  ...collect('/', publicRoutes, []),
]

/**
 * True when a route exists for `path`. The sidebar/bottom nav use this so items whose page
 * hasn't been built yet never render as broken links.
 * @param {string} path  full path, e.g. '/admin/gyms'
 */
export function isRouteRegistered(path) {
  return REGISTERED_ROUTES.some((r) => r.path === path || matchPath({ path: r.path, end: true }, path))
}
