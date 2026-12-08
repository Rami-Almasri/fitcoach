import { Navigate, Outlet, ScrollRestoration, createBrowserRouter } from 'react-router-dom'
import AuthLayout from '../layouts/AuthLayout'
import PublicLayout from '../layouts/PublicLayout'
import AdminLayout from '../layouts/AdminLayout'
import CoachLayout from '../layouts/CoachLayout'
import PlayerLayout from '../layouts/PlayerLayout'
import { GuestOnly, RequireAuth, RequireFeature, RequirePermission, RequirePortal } from './guards/Guards'
import { lazyPage } from './lazyPage'
import adminRoutes from './adminRoutes'
import coachRoutes from './coachRoutes'
import playerRoutes from './playerRoutes'
import publicRoutes from './publicRoutes'
import RouteErrorPage from '../features/errors/RouteErrorPage'
import NotFoundPage from '../features/errors/NotFoundPage'
import ForbiddenPage from '../features/errors/ForbiddenPage'
import ServerErrorPage from '../features/errors/ServerErrorPage'
import { landingPathFor, useAuth } from '../app/AuthProvider'

/** Applies `permission` / `feature` guards declared on route-table entries (recursively). */
function withGuards(entries) {
  return entries.map(({ permission, feature, children, element, ...rest }) => {
    let el = element
    if (feature) el = <RequireFeature feature={feature}>{el}</RequireFeature>
    if (permission) el = <RequirePermission permission={permission}>{el}</RequirePermission>
    return { ...rest, element: el, ...(children ? { children: withGuards(children) } : {}) }
  })
}

function RootLayout() {
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  )
}

/** `/account` → the account page of the user's landing portal. */
function AccountRedirect() {
  const { user } = useAuth()
  return <Navigate to={`${landingPathFor(user)}/account`} replace />
}

function portal(path, key, Layout, crumbKey, entries) {
  return {
    path,
    element: (
      <RequireAuth>
        <RequirePortal portal={key}>
          <Layout />
        </RequirePortal>
      </RequireAuth>
    ),
    handle: { crumb: crumbKey },
    children: [...withGuards(entries), { path: '*', element: <NotFoundPage embedded /> }],
  }
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <PublicLayout />, children: withGuards(publicRoutes) },
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <GuestOnly>{lazyPage(() => import('../features/auth/LoginPage'))}</GuestOnly> },
          { path: '/register', element: <GuestOnly>{lazyPage(() => import('../features/auth/RegisterPage'))}</GuestOnly> },
          { path: '/forgot-password', element: <GuestOnly>{lazyPage(() => import('../features/auth/ForgotPasswordPage'))}</GuestOnly> },
          { path: '/reset-password', element: lazyPage(() => import('../features/auth/ResetPasswordPage')) },
        ],
      },
      portal('/admin', 'admin', AdminLayout, 'shell.portals.admin', adminRoutes),
      portal('/coach', 'coach', CoachLayout, 'shell.portals.coach', coachRoutes),
      portal('/player', 'player', PlayerLayout, 'shell.portals.player', playerRoutes),
      { path: '/account', element: <RequireAuth><AccountRedirect /></RequireAuth> },
      { path: '/403', element: <ForbiddenPage embedded={false} /> },
      { path: '/500', element: <ServerErrorPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
