# Feature inventory

This is a complete map of what FitCoach does, grouped by spec area and portal, with an honest status for each item. It was checked against the backend routes and services and the SPA route tables in December 2026.

| Status | Meaning |
|---|---|
| **Implemented** | Backend and UI both work end to end |
| **Partial** | Works with a limitation (explained in the note). Usually the API exists but the UI is missing, or the reverse. |
| **Integration-ready** | The code path and abstraction exist, but you need provider credentials or a provider implementation (Stripe, FCM, WhatsApp, wearables, AI, Google Calendar…) |

Module flags (`feature:<key>`) are listed in brackets. A super admin can switch modules on or off per gym ([ARCHITECTURE.md §8](ARCHITECTURE.md#8-settings-and-feature-flags)).

---

## 1. Platform and multi-tenancy

| Feature | Status | Notes |
|---|---|---|
| Multiple gyms in one installation (single DB, `gym_id`) | Implemented | Fail-closed scopes, 404 across tenants. See [TENANCY.md](TENANCY.md). |
| Super admin platform mode and acting inside a gym (`X-Gym-Id`) | Implemented | |
| Gym provisioning with an owner account and invitation | Implemented | **Admin → Gyms → New**. Clones role templates. |
| Suspend, activate, delete and restore a gym | Implemented | Suspension revokes every token of the gym's users |
| Per-gym feature flags (17 modules) and the global catalogue | Implemented | **Admin → Feature flags**, and per gym on the gym detail page |
| Per-gym branding (name, logo, favicon, cover, colours, default theme) | Implemented | Drives the MUI theme and branded emails |
| SaaS platform plans and gym subscriptions (limits, included modules) | Partial | API only (`/admin/platform-plans`, `/admin/gyms/{gym}/subscription`). There is no SPA screen and no automated platform→gym charging. `PlanLimitService` exists, but coach and player creation **do not call it yet**, so the `max_coaches` / `max_players` limits are not enforced. |
| System health (DB, queue, cache, storage, scheduler, mail, payments) | Implemented | **Admin → System health** (super admin). The Stripe check reads the wrong config keys and can show "degraded" (see [DEPLOYMENT.md](DEPLOYMENT.md#monitoring)). |
| Audit logs | Implemented | **Admin → Audit logs**, filterable, tenant-isolated |
| Generated OpenAPI 3.1 and Swagger UI | Implemented | `php artisan fitcoach:openapi`, `/api-docs.html` |

## 2. Authentication and account

| Feature | Status | Notes |
|---|---|---|
| Login, logout, remember me (longer token TTL) | Implemented | Sanctum bearer tokens |
| Player self-registration into a gym | Implemented | `/register?gym=<slug>`, controlled by `general.registration_enabled` |
| Forgot and reset password (branded template) | Implemented | |
| Email verification links | Partial | Verify and resend endpoints exist. The `security.require_email_verification` setting is **not enforced** anywhere. |
| Profile (name, phone, avatar, locale, timezone, theme) | Implemented | **Account settings** in every portal |
| Change password, active sessions list, revoke sessions | Implemented | Account settings → Security / Sessions |
| Two-factor authentication | Partial | Schema only (`users.two_factor_*` columns). No endpoints or UI. |
| Login attempt limit | Partial | Hard-coded rate limits (10/min per IP, 5/min per email). The `security.login_max_attempts` setting is unused. |

## 3. Admin portal: gym and people

| Feature | Status | Notes |
|---|---|---|
| My gym profile: contact details, address, hours, social links, localization | Implemented | **Admin → My gym** |
| Branding editor with a live preview | Implemented | **Admin → Branding** |
| Onboarding checklist (info, logo, branding, hours, localization, first coach, first player) | Implemented | Card on My gym |
| Admin dashboard with totals, growth, recent activity, pending actions, alerts and billing widgets | Implemented | Extensible through tagged widgets |
| Coaches: CRUD, avatar, certifications, availability, capacity, suspend, invite, delete (players kept unassigned) | Implemented | **Admin → Coaches** |
| Players: CRUD, avatar, goals, activity timeline, custom fields, suspend, invite | Implemented | **Admin → Players** |
| Assign or change a coach (capacity check) and bulk actions | Implemented | |
| CSV import (dry run, async, template, row errors) and CSV export | Implemented | Import dialog on the Players list |
| Users list, role assignment, suspend and activate | Implemented | **Admin → Users** |
| Roles and permissions editor, duplicate, reassign on delete, escalation guard | Implemented | **Admin → Roles & permissions** |
| Role templates (platform) | Implemented | **Admin → Role templates** (super admin) |
| Typed settings by group (secrets masked) | Implemented | **Admin → Settings**. A few keys are defined but not read by code: `localization.date_format`, `security.login_max_attempts`, `security.require_email_verification`, `nutrition.default_steps_target`. |
| Custom fields for players and coaches | Implemented | **Admin → Custom fields** |
| Lookups: training goals, experience levels, measurement types | Implemented | Admin → Training goals / Experience levels / Measurement types |
| Media library | Partial | `GET/POST/DELETE /media` exists and uploads happen inside editors (CMS, exercises, branding). The **Admin → Media** nav entry has no page yet, so it is hidden. |

## 4. Exercise library and anatomy

| Feature | Status | Notes |
|---|---|---|
| Exercise library: 74 seeded exercises with English and Arabic coaching content | Implemented | Instructions, setup, execution, breathing, mistakes, safety, SEO |
| Muscles (36, hierarchical), equipment (23), categories (9), movement patterns (12) | Implemented | Admin CRUD with reorder and restore |
| Tracking types (weight_reps, reps, time, distance, distance_time, weight_time) | Implemented | Drive the prescription and logging fields |
| Exercise media (uploads or YouTube/Vimeo URLs), alternatives, progressions, regressions | Implemented | |
| Draft, published and archived states; duplicate a platform exercise into the gym | Implemented | |
| Interactive SVG body map (50 regions, front and back) and muscle explorer | Implemented | Player **Muscle map**, public `/muscles`, admin **Body regions** |
| Advanced filters (muscle and role, equipment I have, difficulty, mechanic…) | Implemented | |
| Public exercise library | Implemented | `/exercises` on the public site |
| 3D body model | Integration-ready | Data contract ready (`model_identifier`). No 3D viewer is shipped. See [modules/body-map-svg.md](modules/body-map-svg.md). |
| Coach-authored exercises | Partial | The Coach role has `exercises.create`, but every exercise write endpoint sits under the admin portal. Coaches browse the library read-only. |

## 5. Training: workouts, programs and logging [`training`, `programs`]

| Feature | Status | Notes |
|---|---|---|
| Workout builder: groups (straight, superset, giant set, circuit, EMOM, AMRAP), set types, tempo, RPE/RIR, %1RM, ranges, rest, notes | Implemented | Coach **Workouts**, admin **Workout templates** |
| Templates, duplicate, convert template ↔ workout, archive and restore | Implemented | |
| Program builder: phases, weeks, days, rest days, deload weeks | Implemented | Coach **Programs** |
| Copy week with % load increase (cumulative, rounding) | Partial | API complete (`POST /coach/programs/{id}/weeks/{weekId}/copy`) and tested. The builder's **Duplicate week** menu copies a week as is, with no load increase. Adjust loads by hand, or use the API. |
| Progression rules on programs (`linear`, `double_progression`, `rpe_cap`, `repeat_on_fail`) | Implemented | |
| Assign a program to players (snapshot per player, idempotent, timezone-aware) | Implemented | |
| Pause, resume (shifts dates), cancel or replace an assignment | Implemented | Player profile → Training tab |
| Ad-hoc workout assignment to a date | Implemented | |
| Reschedule a single session | Partial | API works (`PATCH /coach/scheduled-workouts/{id}/reschedule {date}`). The coach Training tab sends `scheduled_date` instead of `date`, so the inline date picker gets a 422 (**frontend bug**). |
| Progression suggestions (pending, apply, dismiss) | Partial | Generated automatically after workouts and covered by tests. The SPA has API helpers but **no screen** lists or applies them yet. |
| Player Today, schedule, skip a session | Implemented | |
| Workout mode: set logging, rest timer, swaps, skip exercise, finish with session RPE and notes, abandon | Implemented | Idempotent and retry-safe |
| Add an extra exercise during a session | Partial | API exists (`POST /player/workout-logs/{log}/exercises`). The workout screen has no "add exercise" control. |
| PR detection (max weight, reps, e1RM, volume, distance, duration) with a celebration | Implemented | First performance is a baseline |
| History, log detail, personal records, per-exercise history | Implemented | |
| Volume stats (per exercise or muscle), training summary, compliance | Implemented | |
| Missed workout marking (hourly) | Implemented | |
| Muscle recovery estimate | Implemented | Marked as an estimate |
| Coach roster compliance | Partial | API `GET /coach/training/compliance` exists. The **Coach → Analytics** nav item has no page. |

## 6. Progress and coaching tools [`progress`, `checkins`, `habits`, `recovery`]

| Feature | Status | Notes |
|---|---|---|
| Body measurements with unit conversion, summary and charts | Implemented | Player **Progress**, coach player tab |
| Progress photos (private, signed URLs, visibility, before/after slider) | Implemented | |
| Goals (create, achieve, celebration) | Implemented | Player **Progress → Goals** |
| Check-in form builder (question types, metric mapping), assign, schedule, reminders | Implemented | Coach **Check-ins → Forms** |
| Check-in submission (photo answers) and coach review with feedback | Implemented | |
| Habits: library, assign, daily logging, streaks | Implemented | Coach **Habits**, player **Habits** |
| Recovery log and readiness score (estimate) | Implemented | Player **Recovery** |
| Daily metrics (manual steps and similar) | Implemented | Manual source today |
| Streaks (workouts, habits, check-ins, logins) | Implemented | |
| Coach alerts (inactive, missed workouts, overdue check-ins, low compliance, weight change, expiring membership, new PRs) | Implemented | Coach **Alerts** |
| Private coach notes | Implemented | Player profile → Notes |
| Admin access to habits and check-in forms | Partial | The admin nav lists Habits and Check-in forms, but those pages are registered only in the coach portal. Owners and managers use the coach portal for them. |

## 7. Scheduling [`calendar`, `classes`]

| Feature | Status | Notes |
|---|---|---|
| Unified calendar (appointments, workouts, check-ins, classes) | Implemented | Coach and player **Calendar** |
| Appointments: overlap check, coach availability, status flow, player booking and cancel cutoff | Implemented | |
| Appointment types (shared library) | Implemented | Admin API. Managed through lookups. |
| Gym classes: sessions, recurring generation, capacity, waitlist with auto-promotion, attendance | Implemented | Admin **Classes**, player **Classes**. Off by default. |
| Google Calendar sync | Integration-ready | `CalendarProvider` contract and catalogue entry. Needs OAuth and a provider implementation. |

## 8. Communication [`messaging`]

| Feature | Status | Notes |
|---|---|---|
| 1:1 messaging with role rules, attachments, read receipts, edit and delete, mute | Implemented | **Messages** in every portal |
| Group conversations (staff only) | Implemented | |
| Real-time delivery | Partial | Polling. `MessageSent` is broadcast-ready (Reverb) but broadcasting is not configured. |
| Notification centre and per-event, per-channel preferences | Implemented | Bell popover, `/notifications`, `/settings/notifications` |
| Notification templates per event, channel and locale (customize, preview, reset) | Implemented | **Admin → Notification templates** |
| Branded HTML email (gym logo and colour, RTL) | Implemented | Needs a real mail transport in production |
| Announcements (audience targeting, scheduling) | Implemented | Admin and coach **Announcements** |
| Web and mobile push notifications | Integration-ready | Subscription API and `PushChannel` exist. The default driver only logs, and `FcmPushProvider` is a skeleton. The SPA has no service worker or subscription UI yet. Needs FCM credentials and an implementation. |
| WhatsApp messaging | Integration-ready | `MessagingProvider` contract and catalogue entry only |
| Some events (`checkin.reviewed`, `appointment.booked`, `appointment.cancelled`, `class.booked`, `membership.expired`, `contact.received`) | Partial | Their templates are seeded and sent, but they are missing from `config/fitcoach_notification_events.php`. They are therefore absent from the preferences screen, and template editing cannot validate their variables. |

## 9. Nutrition [`nutrition`]

| Feature | Status | Notes |
|---|---|---|
| Food database (108 seeded foods including Middle Eastern staples), categories, serving units, barcode lookup | Implemented | Admin **Food database** |
| Meal plan builder (meals, items, computed macros), templates, duplicate, assign | Implemented | Coach **Nutrition → Meal plans** |
| Nutrition targets history per player | Implemented | Coach player Nutrition tab |
| Player food diary (server-computed macros, custom foods), water tracking, daily summary and adherence | Implemented | Player **Nutrition**, **Meal plans** |

## 10. Billing [`payments`]

| Feature | Status | Notes |
|---|---|---|
| Membership plans (intervals, trials, features, included modules, self-cancel) | Implemented | Admin **Membership plans** |
| Memberships: assign, change plan, pause, resume, cancel, renew, extend, full state machine and history | Implemented | Admin **Memberships** |
| Invoices: drafts, finalize, void, uncollectible, gap-free numbering, tax, print view | Implemented | Admin **Invoices** |
| PDF invoices | Partial | Print-ready HTML that the browser saves as PDF. No server-side PDF. |
| Manual payments with an idempotency key; partial refunds | Implemented | Admin **Payments** |
| Coupons (percent or fixed, limits, plan restriction) | Implemented | Admin **Coupons** |
| Revenue and membership reports (MRR, churn, cohorts) and CSV export | Implemented | Admin **Reports** |
| Player membership page, self-cancel, checkout, invoices | Implemented | Player **Membership** |
| Online card payments (Stripe Checkout, subscriptions, webhooks, refunds) | Integration-ready | Fully implemented and tested. Needs `STRIPE_SECRET` and `STRIPE_WEBHOOK_SECRET`, plus `provider_price_id` for recurring plans. One platform account (no Connect). |
| Other gateways (PayTabs, Tap, Checkout.com…) | Integration-ready | Implement `PaymentGateway` |
| Session counting for `max_sessions` plans | Partial | The field exists on the plan. Booking does not count against it. |

## 11. Gamification [`gamification`, `challenges`]

| Feature | Status | Notes |
|---|---|---|
| Points and XP from workouts, PRs, check-ins, habits and daily login (rules, daily caps) | Implemented | Admin **Badges & gamification → Point rules** |
| Levels (10 seeded) | Implemented | |
| Badges (15 seeded, data-driven criteria, secret badges, points reward) | Implemented | |
| Leaderboards (opt-in, privacy-friendly names) and configurable boards | Implemented | Player **Leaderboard** |
| Challenges (metric or custom, public or invite, finalize with ranks and points) | Implemented | Admin and coach **Challenges**, player **Challenges** |
| Achievements page | Implemented | Player **Achievements** |
| Streak badges include habits and check-ins | Partial | The `streak_days` metric counts workouts only |
| Coach challenges menu entry | Partial | `/coach/challenges` is registered, but `coachNav` has no Challenges item. Reach it by URL or from links. |

## 12. CMS, public website and marketplace [`cms`, `marketplace`]

| Feature | Status | Notes |
|---|---|---|
| Page builder with 14 section types (hero, text, image, video, CTA, features, pricing, testimonials, coaches, FAQ, gallery, stats, programs, contact) | Implemented | Admin **Pages** |
| Draft and published states, preview links, navigation placement | Implemented | |
| Blog (categories, tags, scheduling, reading time, views) | Implemented | Admin **Blog** |
| FAQ (categories) and FAQPage JSON-LD | Implemented | Admin **FAQ** |
| Contact form (honeypot, throttle) and inbox | Implemented | Admin **Pages → Contact messages** tab |
| SEO: meta, Open Graph, JSON-LD, sitemap.xml, robots.txt, indexing switch | Implemented | `seo.*` settings |
| Public coach directory and profiles (contact opt-in) | Implemented | |
| Coach public profile editor (headline, show contact) | Partial | API `GET/PUT /coach/public-profile` only. No coach UI (`cmsCoachRoutes` is empty). |
| Legal page templates (terms, privacy, cancellation, membership terms, coaching disclaimer) | Partial | Created by the seeder for existing gyms. **New gyms don't get them automatically**: provisioning does not call `LegalPageTemplates::ensureFor`. |
| Program marketplace: public listing, purchase (free, gateway or manual), reviews | Implemented | Public **Programs**. Off by default. |
| Marketplace moderation (listings, reviews), purchases confirm and refund, payouts ledger | Implemented | Admin **Pages → Marketplace** tab (UI covers moderation; purchases and payouts are API) |
| Coach marketplace listings and revenue | Partial | API only (`/coach/marketplace/listings`, `/coach/revenue`). No coach UI. |
| Coach payouts | Partial | Bookkeeping records only, no money transfer |

## 13. Integrations and AI [`ai`, `wearables`]

| Feature | Status | Notes |
|---|---|---|
| Integration registry (write-only encrypted credentials, connection test) | Partial | API complete (`/admin/integrations`). The **Admin → Integrations** nav item has no page yet. |
| AI drafts (workout draft, progress summary, exercise alternatives, player insight) with Anthropic | Integration-ready | Backend complete (queued, anonymised context, never auto-applied). Needs an Anthropic API key in the integration registry and the `ai` feature on. No coach UI yet. |
| OpenAI provider | Integration-ready | Implement `AiProvider` |
| Wearables (Garmin, Fitbit, WHOOP, Oura, Apple Health) | Integration-ready | `WearableProvider` contract and `daily_metrics.source`. Needs OAuth/partner access and implementations. Apple Health needs a native app. |
| Per-gym SMTP, Mailgun or SES | Integration-ready | Catalogue entries. The platform mailer is used today. |
| Stripe per-gym keys in the registry | Integration-ready | Stored but not yet read by billing, which uses the platform env keys |

## 14. Privacy and compliance

| Feature | Status | Notes |
|---|---|---|
| Data export (JSON/ZIP, signed 24 h link, 7-day expiry) | Partial | API and job complete (`POST /me/data-export`, `GET /me/data-exports`). No SPA screen yet. |
| Account deletion with a retention window, cancel, then anonymization | Partial | API and daily command complete (`POST /me/delete-account`, `POST /privacy/cancel-deletion`). No SPA screen yet. |
| Consent ledger (terms, privacy, health data, marketing, photos) with versions | Partial | `/me/consents` API complete. Registration validates `accept_terms` and sets `players.consented_at`, but **does not record `consents` rows** (`ConsentService::record` is not called). |
| Progress photo default visibility, anonymized workout history on delete | Implemented | Privacy settings |

## 15. Cross-cutting UX

| Feature | Status | Notes |
|---|---|---|
| English and Arabic with full RTL, localized numbers, dates and currency | Implemented | |
| Light, dark and system themes driven by gym branding | Implemented | |
| Responsive layouts; the player mobile bottom bar | Implemented | |
| Loading skeletons, empty states with calls to action, error states with retry on every page | Implemented | |
| Permission- and feature-aware navigation and guards | Implemented | |
| Installable PWA and offline mode | Partial | Not implemented. Workout logging is retry-safe, so it tolerates flaky networks. |
