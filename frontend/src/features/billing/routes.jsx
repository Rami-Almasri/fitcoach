import { lazy } from 'react'
import { lazyPage } from '../../routes/lazyPage'
import { setPlayerMembershipSlot } from '../admin/players/profileTabs'
import './i18n'

/**
 * Billing module routes (spread into the portal route tables). Paths match routes/nav/*.js.
 * Every admin route needs the `payments` module; the backend enforces the same.
 */
const F = 'payments'

export const billingAdminRoutes = [
  { path: 'membership-plans', permission: 'memberships.view', feature: F, handle: { crumb: 'nav.membershipPlans' }, element: lazyPage(() => import('./plans/MembershipPlansPage')) },
  {
    path: 'memberships',
    handle: { crumb: 'nav.memberships' },
    children: [
      { index: true, permission: 'memberships.view', feature: F, element: lazyPage(() => import('./memberships/MembershipsPage')) },
      { path: ':id', permission: 'memberships.view', feature: F, handle: { crumb: 'common.details' }, element: lazyPage(() => import('./memberships/MembershipDetailPage')) },
    ],
  },
  { path: 'coupons', permission: 'coupons.manage', feature: F, handle: { crumb: 'nav.coupons' }, element: lazyPage(() => import('./coupons/CouponsPage')) },
  { path: 'reports', permission: 'reports.view', feature: F, handle: { crumb: 'nav.reports' }, element: lazyPage(() => import('./reports/RevenueReportsPage')) },
  { path: 'payments', permission: 'payments.view', feature: F, handle: { crumb: 'nav.payments' }, element: lazyPage(() => import('./payments/PaymentsPage')) },
  {
    path: 'invoices',
    handle: { crumb: 'nav.invoices' },
    children: [
      { index: true, permission: 'payments.view', feature: F, element: lazyPage(() => import('./invoices/InvoicesPage')) },
      { path: 'new', permission: 'invoices.manage', feature: F, handle: { crumb: 'billing.invoices.newTitle' }, element: lazyPage(() => import('./invoices/InvoiceEditorPage')) },
      {
        path: ':id',
        handle: { crumb: 'common.details' },
        children: [
          { index: true, permission: 'payments.view', feature: F, element: lazyPage(() => import('./invoices/InvoiceDetailPage')) },
          { path: 'edit', permission: 'invoices.manage', feature: F, handle: { crumb: 'common.edit' }, element: lazyPage(() => import('./invoices/InvoiceEditorPage')) },
        ],
      },
    ],
  },
]

export const billingPlayerRoutes = [
  { path: 'membership', feature: F, handle: { crumb: 'nav.membership' }, element: lazyPage(() => import('./player/PlayerMembershipPage')) },
]

// Compact membership badge in the player profile header (admin portal; filter[player_id] is supported by the API).
setPlayerMembershipSlot(lazy(() => import('./components/PlayerMembershipSlot')))
