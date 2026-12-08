import { Navigate, useLocation } from 'react-router-dom'
import { landingPathFor, useAuth, useCan, useFeature } from '../../app/AuthProvider'
import SplashScreen from '../../components/feedback/SplashScreen'
import ForbiddenPage from '../../features/errors/ForbiddenPage'

/** Renders children only for authenticated users; guests are redirected to /login (with `from`). */
export function RequireAuth({ children }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <SplashScreen />
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

/** Redirects authenticated users away from guest pages (login/register) to their landing portal. */
export function GuestOnly({ children }) {
  const { status, user } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <SplashScreen />
  if (status === 'authenticated') return <Navigate to={location.state?.from || landingPathFor(user)} replace />
  return children
}

/** Requires access to a portal ('admin' | 'coach' | 'player'). */
export function RequirePortal({ portal, children }) {
  const { portals } = useAuth()
  if (!portals.includes(portal)) return <ForbiddenPage />
  return children
}

/**
 * Requires a permission (string or array — ANY match; pass `all` to require every one).
 * Shows the 403 page (or `fallback`) otherwise.
 */
export function RequirePermission({ permission, all = false, fallback, children }) {
  const allowed = useCan(permission, { all })
  if (!allowed) return fallback ?? <ForbiddenPage />
  return children
}

/** Requires a gym feature/module to be enabled. Shows a "module disabled" page (or `fallback`) otherwise. */
export function RequireFeature({ feature, fallback, children }) {
  const enabled = useFeature(feature)
  if (!enabled) return fallback ?? <ForbiddenPage variant="feature" />
  return children
}
