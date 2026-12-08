# FitCoach architecture

This document explains how FitCoach is put together and why. For coding rules, read [CONVENTIONS.md](CONVENTIONS.md). Per-module details are in [modules/](modules/).

- [1. System overview](#1-system-overview)
- [2. Backend layers](#2-backend-layers)
- [3. Folder structure](#3-folder-structure)
- [4. Request lifecycle](#4-request-lifecycle)
- [5. Service layer](#5-service-layer)
- [6. Domain events and listeners](#6-domain-events-and-listeners)
- [7. Notifications pipeline](#7-notifications-pipeline)
- [8. Settings and feature flags](#8-settings-and-feature-flags)
- [9. Media and storage](#9-media-and-storage)
- [10. Caching](#10-caching)
- [11. Queues and scheduler](#11-queues-and-scheduler)
- [12. Frontend architecture](#12-frontend-architecture)
- [13. Extension points](#13-extension-points)
- [14. Key design decisions](#14-key-design-decisions)

---

## 1. System overview

```mermaid
flowchart LR
    subgraph Client
      SPA["React SPA<br/>(Vite build, MUI)"]
    end
    subgraph Server["Laravel 12 API (/api/v1)"]
      MW["Middleware<br/>locale · auth · tenant · bindings · permission · feature"]
      C["Controllers (thin)"]
      S["Services (domain logic)"]
      E["Events / Listeners"]
      N["NotificationService"]
    end
    DB[("MySQL / MariaDB<br/>single DB, gym_id")]
    Q["Queue worker"]
    CRON["Scheduler (cron)"]
    EXT["Stripe · Anthropic · FCM · SMTP"]

    SPA -- "Bearer token, Accept-Language, X-Gym-Id" --> MW --> C --> S --> DB
    S --> E --> N
    N -- "in_app (sync)" --> DB
    N -- "mail / push" --> Q --> EXT
    EXT -- "webhooks" --> MW
    CRON --> S
```

| Concern | Choice |
|---|---|
| Deployment shape | Monorepo: `backend/` (API) and `frontend/` (static SPA). They can be deployed separately. |
| API style | REST, JSON envelope, versioned under `/api/v1` |
| Auth | Laravel Sanctum personal access tokens (bearer). There are no cookies or sessions for the SPA. |
| Tenancy | Single database. A `gym_id` column on every tenant-owned table, applied through global scopes ([TENANCY.md](TENANCY.md)). |
| Authorization | spatie/laravel-permission with teams (team = gym), plus policies for relationships ([PERMISSIONS.md](PERMISSIONS.md)) |
| i18n | `Accept-Language` sets the locale. Translatable DB columns are JSON `{en, ar}`. The SPA keeps UI strings in i18next bundles. |

---

## 2. Backend layers

| Layer | Location | Responsibility |
|---|---|---|
| Routes | `backend/routes/api/v1/<module>.php` | One file per module, auto-loaded by `routes/api.php` inside `prefix('v1')` and `throttle:api` |
| Middleware | `app/Http/Middleware/*` | Locale, tenant, feature flags, public gym resolution, daily activity, tenant-aware bindings |
| Controllers | `app/Http/Controllers/Api/V1/<Area>/` (`Auth`, `Admin`, `Coach`, `Player`, `Public`, `Shared`) | Thin: authorize, validate (FormRequest), call a service, return a Resource. They extend `Api\ApiController` (`success`, `created`, `paginated`, `error`, `noContent`). |
| Validation | `app/Http/Requests/<Area>/…Request.php` | FormRequests with tenant-aware rules (`App\Rules\BelongsToTenant`) |
| Services | `app/Services/<Domain>/…Service.php` | Business logic, transactions, idempotency, event dispatch |
| Models | `app/Models/*` | Eloquent, with the traits `BelongsToGym`, `SharedLibrary`, `Auditable` and `HasTranslations` |
| Resources | `app/Http/Resources/**` | Output shape and localization. Admin `show` endpoints add `translations`. |
| Policies | `app/Policies/*` (`PlayerPolicy`, `CoachNotePolicy`) | Relationship checks: a coach sees only assigned players |
| Events / Listeners / Jobs | `app/Events`, `app/Listeners/<Module>`, `app/Jobs` | Cross-module side effects and background work |
| Contracts | `app/Contracts/*` | Interfaces for pluggable providers: payments, push, AI, wearables, calendar, messaging |
| Support | `app/Support/*` | `TenantContext`, `ListQuery` (search, filter, sort, paginate), the OpenAPI generator, helpers (`tenant()`, `settings()`, `features()`, `audit()`) |

Exceptions under `/api/*` are always rendered as JSON in `bootstrap/app.php`. The mapping is 422 (validation), 401, 403 (including spatie `UnauthorizedException`), 404, 429, and 500 (a generic message when `APP_DEBUG=false`, never a stack trace).

---

## 3. Folder structure

```
fitcoach/
├── README.md
├── docs/                         # this documentation, openapi.json, modules/*.md, screenshots/
├── backend/                      # Laravel 12
│   ├── app/
│   │   ├── Console/Commands/     # scheduled & maintenance commands (see §11)
│   │   ├── Contracts/            # PaymentGateway, PushProvider, AI\AiProvider, Integrations\*
│   │   ├── Enums/                # AppointmentStatus
│   │   ├── Events/               # WorkoutCompleted, PersonalRecordCreated, ProgramAssigned, CheckInSubmitted,
│   │   │                         # MembershipActivated, PaymentCompleted, HabitLogged, MessageSent
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/{Auth,Admin,Coach,Player,Public,Shared}/
│   │   │   ├── Middleware/       # SetTenant, SetLocale, EnsureFeatureEnabled, ResolvePublicGym, RequirePublicGym,
│   │   │   │                     # RecordDailyActivity, Admin/SubstituteTenantBindings, Progress/SubstituteBindingsAfterTenant
│   │   │   ├── Requests/  Resources/
│   │   ├── Jobs/                 # ImportPlayersJob, ProcessWebhookEvent, RefreshPlayerGamification,
│   │   │                         # SendAnnouncementJob, GenerateAiDraft, BuildDataExport
│   │   ├── Listeners/{Cms,Communication,Gamification}/
│   │   ├── Models/ (+ Concerns/BelongsToGym, SharedLibrary, Auditable; Scopes/GymScope)
│   │   ├── Notifications/        # TemplatedNotification, Channels/PushChannel
│   │   ├── Observers/            # ExerciseLibraryObserver (cache versioning)
│   │   ├── Policies/  Providers/  Rules/
│   │   ├── Services/             # AI, Admin, Audit, Billing, Cms, Communication, Dashboard, Exercises, Features,
│   │   │                         # Gamification, Gyms, Integrations, Marketplace, Media, Notifications, Nutrition,
│   │   │                         # Privacy, Progress, Push, Settings, Training
│   │   └── Support/              # Tenancy/TenantContext, Listing/ListQuery, OpenApi/, helpers.php
│   ├── config/                   # fitcoach_permissions|settings|notification_events|integrations|ai|push|privacy|cms.php,
│   │                             # billing.php, morph/<module>.php (merged morph map)
│   ├── database/migrations/      # timestamp prefix per module (2026_01_01 … 2026_01_13)
│   ├── database/seeders/         # Platform, Permission, RoleTemplate, DemoTenant, Modules/Mxx*Seeder
│   ├── lang/{en,ar}/             # API messages
│   ├── resources/views/          # branded mail templates, invoice print view
│   ├── routes/api/v1/*.php       # one file per module
│   ├── routes/console.php        # schedule
│   └── tests/Feature/<Module>/   # feature tests (+ tests/Concerns/CreatesTenantUsers.php)
└── frontend/                     # React 18 + Vite
    └── src/
        ├── api/        # axios client, REST resource factory, param serializer
        ├── app/        # providers (Query, Bootstrap, Auth, Theme, ErrorBoundary, Toast, Confirm)
        ├── components/ # design system (form, table, charts, display, feedback, inputs)
        ├── features/   # <domain>/ pages, api.js, i18n.js, routes.jsx
        ├── hooks/  i18n/  layouts/  utils/
        └── routes/     # router, portal route tables, nav definitions, registry, guards
```

---

## 4. Request lifecycle

An authenticated request such as `GET /api/v1/coach/players/12` passes through these stages:

```mermaid
sequenceDiagram
    autonumber
    participant SPA
    participant L as SetLocale
    participant A as auth:sanctum
    participant T as tenant (SetTenant)
    participant B as Bindings (tenant-aware)
    participant P as permission:x
    participant F as feature:x
    participant C as Controller
    participant S as Service
    participant R as Resource
    SPA->>L: Accept-Language: ar
    L->>A: app()->setLocale('ar')
    A->>T: user from bearer token
    T->>B: TenantContext::set(user.gym_id) (+ spatie team id)
    B->>P: {player} resolved inside the gym scope → 404 if foreign
    P->>F: 403 if the permission is missing
    F->>C: 403 {errors:{feature:[key]}} if the module is disabled
    C->>S: FormRequest-validated data + policy check
    S-->>C: models (transaction, events after commit)
    C->>R: JsonResource
    R-->>SPA: {success, message, data[, meta]}
```

1. **Locale.** `SetLocale` is prepended to the `api` group. It takes the first active language from `Accept-Language`, falls back to the user's `locale`, then to `config('app.locale')`.
2. **Authentication.** `auth:sanctum` validates the bearer token. Token expiry is one day by default, or `security.token_ttl_days` (30 by default) when the login sets `remember=true`.
3. **Tenant.** `SetTenant` (alias `tenant`) blocks inactive users and users of non-operational gyms. It then sets `TenantContext` to the user's `gym_id` and sets the spatie permission team id. A **super admin** may send `X-Gym-Id` to act inside a gym. Without it, the context is put in *bypass* (platform) mode. See [TENANCY.md](TENANCY.md).
4. **Bindings.** `bootstrap/app.php` moves `SetTenant` ahead of `SubstituteBindings` in the middleware priority list, so implicit `{model}` bindings resolve under the gym scope. Some modules also use `SubstituteTenantBindings` or `SubstituteBindingsAfterTenant`, or resolve ids by hand in the controller (library, billing, messaging). A record from another gym is a **404**, never a 403.
5. **Permission.** `permission:<key>` (spatie `PermissionMiddleware`). `Gate::before` grants everything to `is_super_admin`.
6. **Feature.** `feature:<key>` (`EnsureFeatureEnabled`) checks `features()->enabled()` for the current gym. Platform mode is not restricted.
7. **Controller.** A FormRequest validates and authorizes the input. Policies check relationships, for example `PlayerPolicy` (assigned coach or `players.view_all`).
8. **Service.** Runs the domain logic in a transaction and dispatches domain events after commit.
9. **Resource.** Returns the localized output inside the envelope (see [API.md](API.md#response-envelope)).

Rate limiters are defined in `AppServiceProvider` and `BillingServiceProvider`:

| Limiter | Limit |
|---|---|
| `api` | 240/min per user or IP |
| `auth` | 10/min per IP and 5/min per email |
| `uploads` | 30/min |
| `webhooks` | 300/min per IP |

Some routes have their own throttles. For example, the public contact form allows 5/min and data export allows 5/hour.

---

## 5. Service layer

Controllers stay thin. Every non-trivial rule lives in a service, and services are resolved from the container (several are singletons). Some representative services:

| Domain | Services |
|---|---|
| Gyms and people | `Gyms\GymProvisioningService` (create gym, clone role templates), `Admin\{GymService, CoachService, PlayerService, PlayerImportService, PlayerExportService, RoleService, UserAccountService, CustomFieldService, SystemHealthService, CoachStatsService}` |
| Exercise library | `Exercises\{ExerciseService, ExerciseQuery, LibraryReadService, ExerciseLibraryCache, ExercisePrescriptionSchema, LibrarySupport}` |
| Training | `Training\{WorkoutBuilderService, ProgramBuilderService, ProgramAssignmentService, WorkoutLogService, PersonalRecordService, ProgressionService, ComplianceService, TrainingVolumeService, ExerciseHistoryService, MuscleRecoveryService}` |
| Progress and coach tools | `Progress\{MeasurementService, ProgressPhotoService, CheckInFormService, CheckInService, HabitService, ReadinessService, StreakService, CalendarService, AppointmentService, ClassBookingService, CoachAlertService, DashboardService, UnitConverter, GymClock}` |
| Communication | `Communication\{MessagingService, AnnouncementService}`, `Notifications\{NotificationService, MailBranding}`, `Push\{LogPushProvider, FcmPushProvider}` |
| Nutrition | `Nutrition\{NutritionService, MealPlanService, NutritionCalculator}` |
| Billing | `Billing\{MembershipService, InvoiceService, PaymentService, CheckoutService, CouponService, WebhookService, RevenueService, MembershipReportService, PlanLimitService, PlatformSubscriptionService}`, `Billing\Gateways\{GatewayManager, ManualGateway, StripeGateway}` |
| Gamification | `Gamification\{PointsService, BadgeEvaluator, MetricResolver, LevelService, ChallengeService, LeaderboardService}` |
| CMS and marketplace | `Cms\{PageService, SectionSchemaRegistry, SectionResolver, ContentSanitizer, SeoService, LegalPageTemplates}`, `Marketplace\MarketplaceService` |
| Integrations, AI, privacy | `Integrations\IntegrationRegistry`, `AI\{AiProviderFactory, AiDraftService}`, `Privacy\{DataExportService, AccountDeletionService, ConsentService, PrivacyRegistry}` |
| Cross-cutting | `Settings\SettingsService`, `Features\FeatureService`, `Audit\AuditLogger`, `Media\MediaService`, `Dashboard\AdminDashboardService` |

Recurring service patterns:
- **Transactions and row locks** where money or counters are involved: invoice sequences, coupon redemptions, class bookings, appointment overlap checks and workout completion.
- **Idempotency** through natural unique keys, so retries are safe. See [§14](#14-key-design-decisions).
- **Defensive cross-module reads.** Dashboards, alerts, badge metrics and the privacy registry guard with `Schema::hasTable` / `class_exists`. A missing or failing module gives a `null` section, never a 500.

---

## 6. Domain events and listeners

Events are dispatched **after the database transaction commits** (`DB::afterCommit`), so listeners never see rolled-back data.

| Event (payload) | Dispatched by | Listeners and side effects |
|---|---|---|
| `WorkoutCompleted(WorkoutLog)` | `WorkoutLogService::complete` | `Gamification\AwardActivityPoints` → points, then `RefreshPlayerGamification` (challenges and badges). The service also notifies the coach (`workout.completed`). |
| `PersonalRecordCreated(PersonalRecord)` | `WorkoutLogService` on completion (one per record detected by `PersonalRecordService`) | `AwardActivityPoints`. One aggregated `pr.created` notification goes to the player. |
| `ProgramAssigned(ProgramAssignment)` | `ProgramAssignmentService::assign` | The `program.assigned` notification is sent by the service |
| `CheckInSubmitted(CheckIn)` | `CheckInService::submit` | `AwardActivityPoints`. The coach is notified (`checkin.submitted`). |
| `HabitLogged(HabitLog)` | `HabitService::log` | `AwardActivityPoints` |
| `MembershipActivated(Membership)` | `MembershipService` | The `membership.activated` notification |
| `PaymentCompleted(Payment)` | `PaymentService` | `Cms\GrantMarketplaceAccessOnPayment` (program purchases), and the `payment.completed` notification |
| `MessageSent` | `MessagingService` | Implements `ShouldBroadcastNow`. It only broadcasts when `BROADCAST_CONNECTION` is not `null`/`log` (ready for Reverb). |
| `Illuminate\Auth\Events\Registered` | `AuthController::register` | `Communication\SendWelcomeNotification` (queued) → `user.welcome` |

Listeners are auto-discovered by their type-hint. Each listener runs inside the correct gym (`TenantContext::runAs`) and never throws back into the request.

---

## 7. Notifications pipeline

```mermaid
flowchart LR
    A["Service calls<br/>NotificationService::notify(users, 'event.key', vars)"] --> B{"For each recipient × channel"}
    B --> C["Template lookup<br/>gym override → platform default<br/>(notification_templates: event, channel, locale JSON)"]
    C --> D{"Channel enabled for gym?<br/>notifications.email_enabled / push_enabled"}
    D --> E{"User opted out?<br/>notification_preferences<br/>(unless configurable: false)"}
    E --> F["in_app → notifications table (sync)"]
    E --> G["mail → queued, branded Blade view<br/>(gym logo, colour, RTL)"]
    E --> H["push → queued PushChannel → PushProvider (log | fcm)"]
```

- **The catalogue** is `config/fitcoach_notification_events.php`. It lists the event keys, the allowed `{{variables}}` with sample values, the channels, and whether users may opt out. Template placeholders are validated against it, and an unknown variable returns 422.
- **Text lives in the DB.** `notification_templates` rows have `gym_id NULL` for platform defaults, seeded in English and Arabic for `in_app` and `mail`. A gym may *customize* a template (this copies it to a gym override) and later *reset* it. Global variables `recipient_name`, `gym_name` and `app_name` are injected automatically.
- **Throttling:** `message.received` is limited to one notification per conversation per recipient every 5 minutes (`notifyThrottled`), and muted conversations are skipped.
- **Mail** uses `resources/views/mail/templated.blade.php` through `MailBranding`, which applies the gym logo, name, primary colour and support email, and sets `dir="rtl"` for Arabic.
- **Push** goes through `App\Contracts\PushProvider`, chosen by `FITCOACH_PUSH_DRIVER=log|fcm`. The default `LogPushProvider` only logs. `FcmPushProvider` is a documented skeleton that reports "skipped" when credentials are missing and never fakes delivery.
- **Announcements:** `SendAnnouncementJob` fans out in chunks of 200. It claims the announcement atomically (`draft|scheduled → sending`), so nothing is ever sent twice. Scheduled sends go through `announcements:send-scheduled`, which runs every minute.

Details: [modules/communication.md](modules/communication.md).

---

## 8. Settings and feature flags

### Settings
- **Schema** in `config/fitcoach_settings.php`: the key, group, type (`string|text|integer|float|boolean|json|select`), the default and validation rules. There are 68 keys in groups such as general, localization, security, workout, compliance, recovery, calendar, nutrition, gamification, privacy, notifications, email, payments, membership, seo and marketplace.
- **Values** in the `settings` table. A row with `gym_id NULL` is the platform value, and a gym row overrides it. You read them with `settings()->get('workout.default_rest_seconds', $default, $gymId = current)`.
- They are cached per gym for an hour and invalidated by a global version counter (`settings:version`).
- They are edited in **Admin → Settings** (`GET/PUT /admin/settings`, `POST /admin/settings/reset`). Keys containing secret/password/token/api_key are masked and audited only as `[changed]`.

### Feature flags
- The `features` catalogue has 17 modules: training, programs, progress, checkins, habits, recovery, calendar, messaging, nutrition, gamification, challenges, payments, classes, marketplace, cms, wearables and ai. Each has a `default_enabled`, and `classes`, `marketplace`, `wearables` and `ai` are off by default.
- `gym_features` holds per-gym overrides. You read them with `features()->enabled('nutrition')`. They are cached and versioned (`features:version`).
- They are enforced on routes with `feature:<key>`, and in the SPA with `useFeature(key)` and the `feature` property of route-table entries.
- A super admin manages the catalogue (**Admin → Feature flags**, `features.manage`) and the per-gym overrides (`/admin/gyms/{gym}/features`). Assigning a SaaS platform plan syncs its `included_modules` into `gym_features`.

---

## 9. Media and storage

- `App\Services\Media\MediaService::store($file, $collection, $owner, $private)` validates the file against a MIME whitelist with per-kind size caps (images 10 MB, video 200 MB, documents 20 MB). It creates a tenant-aware `media` row (uuid, owner morph, collection, kind, size, dimensions) and generates a 480 px GD thumbnail for images.
- **Public files** are stored on the `public` disk under `gyms/{gym_id}/{collection}/Y/m/<uuid>.<ext>` and served through `storage:link`.
- **Private files** (progress photos, check-in photo answers, message attachments, data exports) are stored on the `local` disk and are **only** reachable through signed, temporary URLs: `GET /api/v1/media/private/{media}` with the `signed` middleware. Progress photo URLs expire after 30 minutes and data export links after 24 hours.
- Exercise media can also be external URLs (YouTube or Vimeo), which are turned into embeddable URLs.

---

## 10. Caching

| Cache | Key and strategy | Invalidation |
|---|---|---|
| Settings | `settings:v{version}:{gym\|platform}`, 1 h | `SettingsService::flush()` bumps `settings:version` |
| Feature flags | `features:{version}:{gym}`, 1 h | `FeatureService::flush()` bumps the version |
| Active languages | `languages:active`, 1 h | TTL |
| Exercise library (muscles, equipment, categories, patterns, body map, filter facets) | `exlib:{name}:{gym\|p}:{locale}:{platformVer}:{gymVer}:{hash}`, 6 h | `ExerciseLibraryObserver` bumps the gym or platform version on save, delete or restore. A platform write invalidates every gym. |
| Coach alerts | Per coach, 5 min | TTL, or `?refresh=1` |
| Notification throttle | Per conversation and recipient, 5 min | TTL |
| Scheduler heartbeat | `fitcoach:scheduler:heartbeat` | Written every minute by `fitcoach:heartbeat` |
| Spatie permissions | spatie cache | `forgetCachedPermissions()` after role changes |

Every key is versioned, so **no cache tags are required**. The database, file and Redis cache stores all work.

---

## 11. Queues and scheduler

**Queued work** (`QUEUE_CONNECTION=database` by default; Redis is recommended in production):

| Job / queued listener | Purpose |
|---|---|
| Mail and push channels of `TemplatedNotification` | Delivery |
| `SendAnnouncementJob` | Announcement fan-out |
| `Admin\ImportPlayersJob` | Async CSV player import (result cached for 24 h) |
| `Billing\ProcessWebhookEvent` | Processes a stored `webhook_events` row exactly once |
| `Gamification\RefreshPlayerGamification` | Challenge progress and badge evaluation after points |
| `GenerateAiDraft` | AI draft generation |
| `BuildDataExport` | GDPR data export ZIP |
| `SendWelcomeNotification` (listener) | Welcome message |

**Scheduler** (`routes/console.php`; run `php artisan schedule:run` every minute):

| Command | Frequency | What it does |
|---|---|---|
| `announcements:send-scheduled` | Every minute | Sends announcements whose `scheduled_at` has passed |
| `fitcoach:heartbeat` | Every minute | Writes the heartbeat that System Health reads (stale after 5 min) |
| `training:mark-missed` | Hourly | Marks past scheduled workouts as missed, using each player's local date |
| `checkins:generate` | Hourly | Creates due check-ins, marks them overdue or missed, sends reminders at each gym's local hour |
| `challenges:finalize` | Hourly | Finalizes ended challenges, ranks participants, awards points |
| `memberships:check` | Daily 02:00 | Scheduled cancellations, auto-resume, past_due and expiry, expiring reminders |
| `privacy:process-deletions` | Daily 03:00 | Anonymizes accounts past the retention window, purges expired exports |

Maintenance commands: `fitcoach:openapi` (regenerate `docs/openapi.json`) and `fitcoach:sync-role-templates` (see [PERMISSIONS.md](PERMISSIONS.md#syncing-role-templates)).

---

## 12. Frontend architecture

### Providers (`src/app/AppProviders.jsx`)
They are nested in this order: `QueryClientProvider` → `BootstrapProvider` (public gym branding from `GET /public/bootstrap`) → `AuthProvider` (token, `/auth/me`, permissions, features, portals) → `AppThemeProvider` (MUI theme from branding: colours, light/dark/system mode, RTL emotion cache) → `ErrorBoundary` → `ToastProvider` (notistack) → `ConfirmProvider`. The router is mounted inside.

### API layer (`src/api/`)
- `client.js` is an axios instance. It sets the base URL from `VITE_API_URL`, attaches the bearer token, `Accept-Language` and `X-Gym-Id`, and normalizes every error into `ApiError {status, message, errors, data}`. A 401 clears the session.
- `resource.js` is a REST factory: `list`, `get`, `create`, `update`, `remove`, `restore`, `action`, `collectionAction`. It switches to multipart automatically when a payload contains a `File`.
- `params.js` serializes filters Laravel-style (`filter[status]=x`, `filter[created_at][from]=…`).

### Routing registry (`src/routes/`)
- `index.jsx` builds a `createBrowserRouter` with the public site (`/`), the auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`), and the three portals (`/admin`, `/coach`, `/player`). The portals are wrapped in `RequireAuth` and `RequirePortal`.
- Portal route tables (`adminRoutes.jsx`, `coachRoutes.jsx`, `playerRoutes.jsx`, `publicRoutes.jsx`) spread each feature's `routes.jsx`. Entries declare `permission` and `feature`. `withGuards()` wraps them in `RequirePermission` (403 page) and `RequireFeature` ("module not enabled" page).
- Nav definitions (`routes/nav/*Nav.js`) list the full planned menu. **An item only shows once a route with the same full path is registered** (`registry.js → isRouteRegistered`) *and* the user passes `useCan` / `useFeature`. In the player menu, `mobile: true` puts the item in the bottom bar (5 at most).
- `lazyPage()` code-splits every page, showing a top progress bar and a skeleton while it loads.

### Design system (`src/components/`)
This includes `PageHeader`, `SectionCard`, `StatCard`, `MetricTile`, `RingProgress`, `DataTable` (server pagination, sort, search, filters, bulk and row actions, URL sync, a mobile card layout), react-hook-form-bound form fields (`FormTranslatableField`, `FormAsyncSelect`, `FormImageUpload`, `FormRepeater`, `FormRichText`, `FormDynamicField`…), chart cards (recharts, reversed axes in RTL) and feedback states. See [frontend/src/components/README.md](../frontend/src/components/README.md).

### Module pattern
```
src/features/<domain>/
  api.js        # createResource(...) + one-off calls
  i18n.js       # i18n.addResourceBundle('en'|'ar', 'translation', {...}) — module-local strings
  routes.jsx    # export const <domain>AdminRoutes / CoachRoutes / PlayerRoutes
  <Page>.jsx    # PageHeader + DataTable / forms; loading, error, empty states
```

### i18n and RTL
- i18next with `src/i18n/locales/en.json` and `ar.json` for the shell, plus per-module bundles registered from each feature's `i18n.js`. These hold **UI chrome only**. Business content arrives already localized through `Accept-Language`.
- Arabic switches `dir="rtl"` on `<html>`, uses `stylis-plugin-rtl` for MUI styles, logical spacing props, `flipInRtl` for directional icons, and IBM Plex Sans Arabic. Charts reverse their x-axis in RTL.
- Formatting (`useFormat`) uses `Intl` with the gym's currency, units and timezone.

### Gating
`useCan('players.create')` and `useFeature('nutrition')` read from the authenticated user's payload. The UI never checks role names, and the backend enforces everything again.

---

## 13. Extension points

| Extension point | How to extend |
|---|---|
| **Admin dashboard widgets** (backend) | Implement `App\Services\Dashboard\DashboardWidget` (`key()`, `data()`), optionally `AuthorizesDashboardWidget::canView(User)`. Tag it in a provider with `$this->app->tag([MyWidget::class], AdminDashboardService::TAG)` (`dashboard.admin.widgets`). A failing widget returns `null` and does not break the dashboard. The billing widgets are an example. |
| **Coach stats** | `app(CoachStatsService::class)->extend('key', fn (Coach $c) => …)` |
| **Player profile tabs** (SPA) | `registerPlayerProfileTab({ key, labelKey, component, permission?, feature?, portals?, order })` from `features/admin/players/profileTabs.js`. The training, progress and nutrition modules use it. |
| **Membership slot** (SPA) | `setPlayerMembershipSlot(Component)` puts a membership badge in the player profile header. Billing registers `PlayerMembershipSlot`. |
| **Payment gateways** | Implement `App\Contracts\PaymentGateway` (`key`, `isAvailable`, `createCheckout`, `refund`, `cancelSubscription`, `verifyWebhook`, `parseEvent`). Register it in `GatewayManager::DRIVERS`, add a handler to `WebhookService::HANDLERS`, and add the key to the `payments.provider` setting options. |
| **Push providers** | Implement `App\Contracts\PushProvider` (`send`, `isConfigured`, `supports`) and bind it through `config/fitcoach_push.php` / `FITCOACH_PUSH_DRIVER` |
| **AI providers** | Implement `App\Contracts\AI\AiProvider` (`key`, `isConfigured`, `complete(prompt, options): AiResponse`). Add it to `AiProviderFactory::DRIVERS` and to the `fitcoach_ai.providers` order. Anthropic is implemented. |
| **Integrations** | Catalogue entries in `config/fitcoach_integrations.php` define credentials (write-only, encrypted), settings and an optional `driver` implementing `TestsConnection`. Contracts: `WearableProvider` (writes `daily_metrics` with `source` = provider key), `CalendarProvider`, `MessagingProvider`. |
| **Notification events** | Add a key, variables and channels to `config/fitcoach_notification_events.php`, and seed platform templates (en and ar; in_app and mail) in your module seeder |
| **Permissions and settings** | Add keys to `config/fitcoach_permissions.php` and `config/fitcoach_settings.php`, grant them in `RoleTemplateSeeder`, then run `fitcoach:sync-role-templates` for existing gyms |
| **CMS sections** | Add a type to `SectionSchemaRegistry` (strict schema) and `SectionResolver`. The builder reads `GET /admin/cms/section-types`. |
| **Badge metrics** | Add a metric to `Gamification\MetricResolver`. Badges and challenges are data-driven (`criteria = {metric, operator, value, period}`). |
| **Routes, morph aliases, seeders** | Drop in `routes/api/v1/<module>.php`, `config/morph/<module>.php` and `database/seeders/Modules/MxxNameSeeder.php`. Each is auto-loaded. |
| **3D body map** | `body_regions.model_identifier` and `muscle_groups.model_identifier` map glTF mesh names to regions. See [modules/body-map-svg.md](modules/body-map-svg.md). |

---

## 14. Key design decisions

### Snapshot program assignments
Programs never reference library workouts directly. Saving a program **deep-copies** each referenced template into a program-owned workout. **Assigning** a program deep-copies every day's workout again into a **per-player snapshot** for each scheduled session, all in one transaction. Editing a template or program never changes plans already in flight. A coach adjusts one player's session by editing that player's snapshot. Assignments are idempotent on `(program_id, player_id, start_date)`.

### Idempotent logging
Workout logging works on unreliable mobile networks:
- Starting a log accepts an `idempotency_key`, unique per player, or reuses the in-progress log for that scheduled workout.
- Sets are **upserted** on `(exercise_log_id, set_number)`.
- Completing a log takes a row lock and a status guard. A second call returns 200 with `meta.newly_completed=false`.
- PRs are unique on `(workout_log_id, exercise_id, type)`.

The same principle applies elsewhere:

| Area | Idempotency key |
|---|---|
| Payments | `idempotency_key` and `provider_payment_id` are unique |
| Webhooks | `(provider, event_id)` is unique |
| Points | `(player_id, source_type, source_id, event_key)` is unique |
| Class bookings | `(session_id, player_id)` is unique |
| Coupon redemptions | `(coupon_id, invoice_id)` is unique |

### PR baselines
A personal record must be a strict improvement over the best of the player's *previous* completed logs. The **first** performance of an exercise is a baseline and never a PR, which avoids a flood of PRs in week one. Warm-up sets never count. Estimated 1RM (Epley or Brzycki, from the `workout.one_rm_formula` setting) is only computed for 1–12 reps and is stored per set at log time.

### Shared library content
Exercises, muscles, equipment, categories, training goals, experience levels, foods, measurement types, appointment types, badges, point rules, gamification levels, custom fields and notification templates use the `SharedLibrary` trait. `gym_id NULL` marks platform content that every gym can see, and a gym row is private to that gym. Gyms edit only their own rows. They **duplicate** a platform row to customize it, and a gym row with the same slug overrides the platform row in exercise detail lookups. Platform content can be improved centrally without overwriting gym customizations.

### No hardcoded business data
Exercises, plans, prices, roles, templates, notification text, CMS content, legal pages and branding are all database records. Seeders populate them idempotently and admins edit them in the UI. Only *technical* constants live in code: permission keys, status machines, question types and tracking types. Seeders never overwrite admin edits (insert-only or `updateOrCreate` on natural keys).

### Other notable decisions
- **Backend is authoritative.** Every endpoint enforces auth, then tenant, then permission, then ownership. UI gating is for UX only.
- **Activation by payment only.** A membership is never activated because the frontend says so. It is activated only by staff confirmation or a verified webhook.
- **No HTML storage.** CMS and blog content is stored as a markdown subset with tags stripped and `javascript:`/`data:` links neutralized. Message bodies are plain text.
- **Dates in local time.** Scheduled workouts, check-in due dates and nutrition "today" use the player's timezone, then the gym's. Appointments are stored in UTC.
- **Everything paginated** (default 20, max 100). The exceptions are small bounded catalogues, such as library lookups (capped at 500) and the permission list.
- **Audit trail.** `Auditable` models write `audit_logs` (old and new values, excluding secrets and private notes). Manual entries use `audit('program.assigned', $model, [...])`.
