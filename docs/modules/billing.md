# Billing module (memberships, payments, invoices, coupons, webhooks, SaaS billing)

Two layers that stay separate:
1. **Gym → player**: membership plans, memberships, invoices, payments, refunds, coupons.
2. **Platform → gym (SaaS)**: platform plans, gym subscriptions, plan limits, module sync.

Both layers use the same payment abstraction, `App\Contracts\PaymentGateway`.

## Tables (migration `2026_01_10_000001`)
`membership_plans`, `memberships`, `membership_events` (status history), `invoice_sequences` (one row per gym, locked to hand out numbers), `invoices`, `invoice_items` (itemable morph), `payments` (payable morph: membership / invoice / program_purchase), `refunds`, `coupons`, `coupon_redemptions`, `webhook_events`, `platform_plans`, `gym_subscriptions`.

Morph aliases are in `config/morph/billing.php`. Technical configuration is in `config/billing.php`: Stripe environment keys, checkout return paths and the keys scrubbed from webhook payloads.

## Endpoints (`routes/api/v1/billing.php`, prefix `/api/v1`)
Gym admin routes require `auth:sanctum`, `tenant`, `permission:portal.admin` and `feature:payments`.

| Method | Path | Permission |
|---|---|---|
| GET | admin/membership-plans (`?archived=1`, `filter[is_active]`, `sort=sort_order`) | memberships.view |
| GET | admin/membership-plans/{id} | memberships.view |
| POST/PUT/DELETE | admin/membership-plans[/{id}] (DELETE archives the plan) | memberships.manage |
| POST | admin/membership-plans/{id}/restore, admin/membership-plans/reorder `{ids}` | memberships.manage |
| GET | admin/memberships (`filter[status]`, `filter[plan_id]`, `expiring_within=N`, `search=`) | memberships.view |
| GET | admin/memberships/{id} (includes events, invoices, payments) | memberships.view |
| POST | admin/memberships `{player_id, plan_id, payment_mode: manual\|pending, method?, coupon_code?, starts_at?, price?}` | memberships.manage |
| POST | admin/memberships/{id}/change-plan \| pause \| resume \| cancel `{immediately}` \| renew `{payment_mode}` \| extend `{days}` | memberships.manage |
| GET | admin/payments, admin/payments/{id} (filters: status, provider, method, player_id, paid_at range, amount range) | payments.view |
| POST | admin/payments/{id}/refund `{amount, reason?}` (partial refunds allowed; cannot exceed the refundable amount) | payments.refund |
| GET | admin/invoices, admin/invoices/{id}, admin/invoices/{id}/print (print-ready HTML) | payments.view |
| POST/PUT/DELETE | admin/invoices[/{id}] (only drafts can be edited or deleted) | invoices.manage |
| POST | admin/invoices/{id}/finalize \| void \| uncollectible | invoices.manage |
| POST | admin/invoices/{id}/payments `{method, amount?, paid_at?}` with header `Idempotency-Key` | payments.record |
| CRUD | admin/coupons[/{id}] | coupons.manage |
| GET | admin/reports/revenue `?from&to&group=day\|week\|month` | reports.view |
| GET | admin/reports/memberships `?from&to` | reports.view |
| GET | admin/billing/summary (dashboard widget data) | reports.view |
| GET | admin/reports/payments/export (CSV, protected against formula injection) | reports.export |
| CRUD | admin/platform-plans[/{id}] | super admin only |
| GET/PUT | admin/gyms/{gym}/subscription `{platform_plan_id, status?, current_period_end?, ...}` | super admin only |
| POST | coupons/validate `{code, plan_id}` (any authenticated gym user, throttled) | — |
| GET | player/membership (current, history, payments, invoices, available_plans, can_self_cancel) | portal.player |
| POST | player/membership/cancel (at period end, only if `plan.self_cancel_allowed`) | portal.player |
| POST | player/checkout `{plan_id, coupon_code?}` (throttled) | portal.player |
| GET | player/invoices, player/invoices/{id}, player/invoices/{id}/print (own invoices only; drafts hidden) | portal.player |
| GET | public/membership-plans?gym={slug} (public, active plans; the controller resolves the gym itself) | public |
| POST | webhooks/{provider} (no auth; signature verified; `throttle:webhooks` = 300/min/IP) | public |

## JSON shapes
- **MembershipPlan**: `{id, name, description, price, currency, billing_interval, interval_count, duration_days, trial_days, features[] (localized strings), included_modules[], max_sessions, is_recurring, self_cancel_allowed, is_public, is_active, sort_order}`. The admin version also has `provider_price_id, active_memberships_count, archived, deleted_at, translations{name, description, features}, created_at`.
- **Membership**: `{id, status, player{id, name, email, avatar_url}, plan{id, name, billing_interval, interval_count, self_cancel_allowed}, plan_id, price, currency, starts_at, ends_at, trial_ends_at, current_period_start, current_period_end, days_remaining, cancel_at_period_end, cancelled_at, cancellation_reason, paused_at, resume_at, past_due_at, auto_renew, provider, coupon{id, code}, allowed_transitions[], events[]?, created_at}`. The admin version adds `notes, provider_subscription_id`.
- **Payment**: `{id, amount, refunded_amount, refundable, currency, status, provider, method, paid_at, failure_reason, invoice{id, number, status}, invoice_id, player{...}, payable{type, id}, refunds[]?, created_at}`. The admin version adds `provider_payment_id, meta, recorded_by`.
- **Invoice**: `{id, number, status, issue_date, due_date, subtotal, discount_total, tax_percent, tax_total, total, amount_paid, balance, currency, coupon{id, code}, notes, paid_at, voided_at, membership_id, player{...}, items[{id, description, quantity, unit_price, total}], payments[]?, allowed_transitions[], created_at}`.
- **Player membership page**: `{current: Membership|null, can_self_cancel, history: Membership[], payments: Payment[], invoices: Invoice[], available_plans: MembershipPlan[]}`.
- **Checkout**: `{membership, invoice, checkout: {provider, type: redirect|instructions, id, url, instructions}}`.
- **Record payment**: `{payment, invoice, replayed}`. A new payment returns 201; a replay with the same key returns 200.
- **Coupon validate**: `{valid, code, type, value, plan_id, currency, subtotal, discount, tax_percent, tax, total}`.

## State machine
`pending → active|trial|cancelled`; `trial → active|past_due|cancelled|expired|paused`; `active → active(renew)|paused|past_due|cancelled|expired`; `paused → active|cancelled|expired`; `past_due → active|cancelled|expired`; `expired → active(renew)`; `cancelled →` (terminal).

Any other transition returns 422 with `errors.status`. Every change writes a `membership_events` row and an audit log entry.

Invoices: `draft → open|void`, `open → paid|void|uncollectible`, `uncollectible → paid|void`. An invoice that has payments cannot be voided; refund the payments instead.

## Payments
- Drivers are `ManualGateway` (the default) and `StripeGateway`. Stripe uses the plain Laravel Http client: Checkout Sessions, Refunds and subscription cancellation. It verifies webhooks with an HMAC-SHA256 of `t.payload` from the `Stripe-Signature` header, a constant-time compare and a 300 s timestamp tolerance.
- The setting `payments.provider` chooses the driver per gym. If Stripe is selected but its keys are missing, the gym falls back to manual.
- **A membership is never activated because the frontend says so.** Activation happens only when an invoice becomes fully paid, either through staff manual confirmation or a verified webhook.
- Idempotency:
  - `payments.idempotency_key` is unique. Manual keys are stored as `manual:{gym}:{sha256(header)}`.
  - `payments.provider_payment_id` is unique.
  - The invoice row is locked (`lockForUpdate`) and the code checks again for an existing payment after taking the lock.
  - A unique-key race returns the payment that won.
  - Reusing a key for a different invoice returns 422.
- Invoice numbers use the prefix from `payments.invoice_prefix` plus a sequence padded to 5 digits. The sequence is per gym and has no gaps; the `invoice_sequences` row is locked (`FOR UPDATE`) while a number is taken. A number is assigned when the invoice is finalized (or when it is paid directly).
- Tax: `payments.tax_percent` is stored on each invoice and applied after the discount.
- A coupon redemption is counted only when its invoice becomes fully paid. The coupon row is locked, redemptions are unique per (coupon, invoice), and `times_redeemed` is incremented atomically. Coupon codes are stored in upper case, so they are case-insensitive.

## Webhooks
`POST /webhooks/stripe` works as follows:
1. Verify the signature. An invalid signature returns 400.
2. Store a `webhook_events` row. `(provider, event_id)` is unique and the payload is scrubbed of card, email and address data.
3. Dispatch the `ProcessWebhookEvent` job, which locks the row and processes the event exactly once.

A duplicate `event_id` returns 200 and does nothing, unless the earlier attempt failed; then the event is reprocessed.

| Event | Handling |
|---|---|
| `checkout.session.completed` / `async_payment_succeeded` | Payment is recorded and the membership activated |
| `invoice.paid` | First payment of a subscription, or a renewal (creates a renewal invoice and extends the period) |
| `invoice.payment_failed` | Membership moves to `past_due` and `payment.failed` is notified |
| `charge.refunded` | The refund difference is recorded |
| `customer.subscription.updated` | `cancel_at_period_end`, period end and status are synced |
| `customer.subscription.deleted` | Membership is cancelled |

The gym is taken from `metadata.gym_id` or from the related membership or payment.

## Scheduled commands (`routes/console.php`)
- `memberships:check` runs daily at 02:00. It:
  - finishes scheduled cancellations;
  - auto-resumes paused memberships when `resume_at` is reached;
  - when a period ends, moves auto-renewing memberships to `past_due` and expires the others;
  - expires `past_due` memberships after `membership.grace_days`;
  - sends `membership.expiring` once, `alerts.membership_expiring_days` before the end (tracked by `expiring_notified_at`).
  Expiry also sends `membership.expired`. Pass `--gym=ID` to process one gym.

## Events & notifications
- Dispatches `MembershipActivated` and `PaymentCompleted`, both after the transaction commits.
- Notification keys: `membership.activated`, `membership.expiring`, `membership.expired`, `payment.completed`, `payment.failed`. Platform templates for in_app and mail, in English and Arabic, are created by `M10BillingSeeder`.

## Settings
`payments.provider`, `payments.tax_percent`, `payments.invoice_prefix`, `payments.manual_instructions` (new), `membership.grace_days`, `alerts.membership_expiring_days`.

## Permissions added
`payments.record`, `invoices.manage`. Owner and Manager receive them automatically through the templates; they were added to Receptionist in `RoleTemplateSeeder`.

**Note for existing gyms:** the per-gym role copies were cloned before these keys existed. Re-sync or grant them in Admin → Roles; the demo dev database was not modified.

## SaaS platform billing
- `PlanLimitService` is meant for other modules to call before they create a coach or player:
  ```php
  app(\App\Services\Billing\PlanLimitService::class)->assertCanAdd($gym, 'players'); // 422 errors.plan_limit
  app(\App\Services\Billing\PlanLimitService::class)->canAdd($gymId, 'coaches');      // bool
  ->summary($gym) // {coaches:{limit, used, remaining}, players:{...}}
  ```
  A gym with no live subscription, or a plan limit of NULL, has no limit. Other modules' code was **not** changed; the coaches and players modules should call this service.
- Assigning or changing a subscription syncs `included_modules` into `gym_features`: listed modules are turned on and the rest of the catalogue is turned off. A plan whose list is empty leaves the gym's features as they are, which suits "Pro = everything".

## Reports and the generic RevenueService
`App\Services\Billing\RevenueService::totals|series|byPlan|byProvider|outstanding($gymId, $from, $to, $filters)`.

Filters are `payable_type` (for example `program_purchase` for marketplace revenue), `payable_ids`, `player_id` and `provider`. The CMS and marketplace module can reuse it.

The memberships report returns active, new, cancelled, churn rate (cancelled ÷ active at the start of the range), retention by 12 monthly cohorts and an MRR estimate (live recurring memberships, price normalised to a month).

## Dashboard
`App\Providers\BillingServiceProvider` (registered in `bootstrap/providers.php`) tags four widgets with `dashboard.admin.widgets`: `billing_revenue_this_month`, `billing_active_memberships`, `billing_cancelled_this_month` and `billing_expiring_soon`. They are visible when a gym is selected, `payments` is enabled and the user has `memberships.view` or `payments.view`. The same data is available at `GET /admin/billing/summary`.

## Decisions
- **No proration** on plan changes: the new price applies from the next renewal invoice, and the change is recorded in the membership's history.
- Self-checkout cancels any earlier pending checkout for the player and voids its unpaid invoices.
- A free plan, or a 100% coupon, activates immediately.
- `max_sessions` is a field on the plan only. Counting sessions belongs to the classes/booking module.
- A refund does not cancel the membership automatically; staff decide.
- Controllers look records up by tenant-scoped id instead of using implicit route-model binding.

## Missing integration
- **Stripe needs keys:** `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` (optionally `STRIPE_API_BASE`, `STRIPE_WEBHOOK_TOLERANCE`). Point the Stripe webhook at `/api/v1/webhooks/stripe`. Recurring Stripe subscriptions also need `membership_plans.provider_price_id`; without it the checkout is a one-off payment.
- One platform-level webhook secret is used (no Stripe Connect). Per-gym Stripe accounts would need a Connect integration.
- Other providers (PayTabs, Checkout.com, Tap, and so on): implement `PaymentGateway`, add the driver to `GatewayManager::DRIVERS`, add a webhook handler to `WebhookService::HANDLERS`, and add the key to the `payments.provider` options.
- Real PDF generation: the print view is HTML that the user saves as PDF from the browser. A PDF library can render the same Blade view (`resources/views/billing/invoice.blade.php`).
- SaaS layer: platform plans and subscriptions are managed manually by a super admin. There is no automated platform→gym charging yet; the gateway abstraction is ready for it.

## Seeder `M10BillingSeeder`
- **Always:** platform plans Starter, Growth and Pro, and the notification templates.
- **Demo:** Iron House on the Growth subscription; plans Monthly Basic 299 AED, Coaching Premium 899 AED/month, Annual VIP 7999 AED/year and 10-Session Pack (one-time, 90 days).
- **Demo memberships:** most players are active, Noor is `past_due` with an open overdue invoice, and Liam's membership expires in 5 days. Sofia has no membership, so the checkout flow can be tried.
- **Demo history:** about 6 months of paid invoices and payments, plus the `WELCOME10` coupon.
- The seeder is idempotent.

## Tests
Run `DB_DATABASE=fitcoach_test_billing php artisan test --filter=Billing`. The tests are in `tests/Feature/Billing/` and include the gamification tests.
