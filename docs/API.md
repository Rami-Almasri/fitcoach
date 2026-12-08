# FitCoach API

The FitCoach backend is a versioned JSON REST API. This page covers the conventions every endpoint follows and gives an index of all **494 paths / 732 operations**. The index is generated from [`openapi.json`](openapi.json). For request and response bodies, see the OpenAPI spec and the per-module notes in [modules/](modules/).

- [Base URL and versioning](#base-url-and-versioning)
- [Authentication](#authentication)
- [Headers](#headers)
- [Response envelope](#response-envelope)
- [Errors](#errors)
- [Pagination, search, filter and sort](#pagination-search-filter-and-sort)
- [Translations in requests and responses](#translations-in-requests-and-responses)
- [Uploads and private files](#uploads-and-private-files)
- [Rate limits](#rate-limits)
- [Idempotency](#idempotency)
- [Webhooks](#webhooks)
- [OpenAPI and Swagger UI](#openapi-and-swagger-ui)
- [Endpoint index](#endpoint-index)

---

## Base URL and versioning

```
http://127.0.0.1:8000/api/v1          # local
https://api.example.com/api/v1        # production (APP_URL + /api/v1)
```

All module routes live under `prefix('v1')`. Each module registers its own file in `backend/routes/api/v1/*.php`, and the files are loaded alphabetically. A health probe is also available at `GET /up` (Laravel, outside `/api`).

## Authentication

FitCoach uses Laravel Sanctum **personal access tokens** sent as bearer tokens. There are no cookies.

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "coach@ironhouse.test", "password": "password", "remember": true, "device_name": "iPhone" }
```

```json
{ "success": true, "message": null,
  "data": { "token": "12|Xyz…", "expires_at": "2027-01-03T10:00:00+00:00",
            "user": { "id": 3, "name": "Alex Morgan", "gym": {…}, "permissions": ["portal.coach", …], "features": {…}, … } } }
```

- Send `Authorization: Bearer <token>` on every authenticated request.
- A token expires after **1 day**, or after `security.token_ttl_days` (default 30) when the login sets `remember: true`.
- Login is refused (422) for suspended users, and for users whose gym is suspended or not operational.
- `GET /auth/me` returns the current user with their **permissions**, **feature flags**, portals and gym branding. The SPA builds all of its gating from this payload.
- `POST /auth/logout` revokes the current token. `GET /auth/sessions`, `DELETE /auth/sessions/{id}` and `DELETE /auth/sessions` manage your other tokens.
- `POST /auth/register` registers a **player** in a gym (`gym` slug, name, email, password plus `password_confirmation`, `accept_terms`). It is only allowed when `general.registration_enabled` is on for that gym.
- `POST /auth/forgot-password` and `POST /auth/reset-password` handle password resets. The reset link points to `FRONTEND_URL/reset-password?token=…&email=…`.

## Headers

| Header | Direction | Purpose |
|---|---|---|
| `Authorization: Bearer <token>` | request | Authentication |
| `Accept: application/json` | request | Always JSON. Errors on `/api/*` are JSON regardless. |
| `Accept-Language: en` / `ar` | request | Response locale for messages and translatable content. Falls back to the user's locale, then the app default. |
| `X-Gym-Id: <id>` | request | **Super admins only.** Act inside a gym. Without it, a super admin works in *platform mode* with scopes bypassed. Ignored for regular users. See [TENANCY.md](TENANCY.md#5-super-admin-context-x-gym-id). |
| `X-Gym-Slug: <slug>` or `?gym=<slug>` | request | **Public endpoints.** Choose the gym whose public content to return. |
| `Idempotency-Key: <uuid>` | request | Manual payment recording (`POST /admin/invoices/{id}/payments`) |
| `Stripe-Signature` | request | Stripe webhook verification |

## Response envelope

Every response produced by `ApiController` uses one of these envelopes:

```jsonc
// success (200 / 201)
{ "success": true, "message": "Saved.", "data": { … } }

// paginated list
{ "success": true, "message": null, "data": [ … ],
  "meta": { "current_page": 1, "last_page": 4, "per_page": 20, "total": 73, "from": 1, "to": 20 } }

// error
{ "success": false, "message": "The given data was invalid.", "errors": { "email": ["The email field is required."] } }
```

Some endpoints add extra keys to `meta`, for example `meta.unread_count` on notifications, `meta.current` on nutrition targets, `meta.newly_completed` on workout completion, and cursor info (`has_more`, `oldest_id`, `newest_id`) on messages.

## Errors

| Status | When | Body |
|---|---|---|
| 400 | Invalid webhook signature, or malformed input outside validation | `{success:false, message}` |
| 401 | Missing, invalid or expired token | `message: "Unauthenticated."` |
| 403 | Missing permission, policy denial, suspended user or gym, **disabled module** (`errors.feature: ["nutrition"]`), privilege escalation attempt (`errors.permissions`), editing a platform library row | |
| 404 | Unknown id **or a record from another gym**. Tenant isolation never reveals that a record exists. | |
| 409 | Conflict, for example a data export already in progress | |
| 422 | Validation errors (`errors.{field}`), invalid state transitions (`errors.status`), plan limits (`errors.plan_limit`), unknown template placeholders | |
| 429 | Rate limit exceeded | |
| 500 | Server error. A generic message when `APP_DEBUG=false`, never a stack trace. | |

Nested validation keys use dot notation, for example `exercises.0.sets.2.weight_kg`. The SPA maps them onto form fields with `useServerErrors`.

## Pagination, search, filter and sort

List endpoints are built with `App\Support\Listing\ListQuery`:

| Parameter | Example | Notes |
|---|---|---|
| `page` | `page=2` | |
| `per_page` | `per_page=50` | Default **20**, maximum **100** |
| `search` | `search=jordan` | Searches whitelisted columns and relations, case-insensitive. Translatable names match in any locale. |
| `filter[<field>]` | `filter[status]=active` | Exact match on whitelisted fields |
| `filter[<field>][from]` / `[to]` | `filter[created_at][from]=2026-01-01` | Date ranges |
| `filter[<field>][]` | `filter[ids][]=1&filter[ids][]=2` | Multiple values |
| `sort` | `sort=-created_at` | Whitelisted columns only. A leading `-` means descending. |
| `trashed` | `trashed=1` | Include soft-deleted rows (admin lists) |

Some library endpoints also accept bare filter names (`?muscle=chest` as well as `filter[muscle]`). Small bounded catalogues (equipment, categories, muscles, permissions, the per-gym feature list) return the full list, capped at 500, without pagination. Messages use cursor paging (`before_id`, `after_id`, `limit`).

## Translations in requests and responses

- Responses contain the string for the request locale (`"name": "Bench Press"`). Admin `show` endpoints also include `"translations": {"name": {"en": "Bench Press", "ar": "ضغط البنش"}}`.
- Writes accept either a plain string, which is stored under the request locale, or an object `{"en": "...", "ar": "..."}`. An empty locale value removes that locale.

## Uploads and private files

- Uploads are `multipart/form-data`. Updates that include files use `POST` with `_method=PUT`, or the dedicated upload endpoints (`…/avatar`, `…/media/{type}`).
- MIME types are whitelisted and size-capped (images 10 MB, video 200 MB, documents 20 MB). Message attachments allow 5 files of at most 10 MB each.
- Private files (progress photos, check-in photos, attachments, data exports) are returned as **temporary signed URLs** (`/api/v1/media/private/{media}?signature=…`), never as storage paths.

## Rate limits

| Limiter | Applies to | Limit |
|---|---|---|
| `api` | All `/api/v1` routes | 240/min per user (or IP) |
| `auth` | Login, register, forgot/reset password, email verification resend, cancel deletion | 10/min per IP **and** 5/min per email |
| `uploads` | Upload endpoints | 30/min per user |
| `webhooks` | `POST /webhooks/{provider}` | 300/min per IP |
| Route-specific | Individual routes | `POST /public/contact` 5/min per IP · `POST /me/data-export` 5/hour · `POST /player/checkout` 10/min · `POST /coupons/validate` 30/min · marketplace purchase 20/min · AI drafts 20/min · integration test 10/min |

## Idempotency

| Operation | Mechanism |
|---|---|
| Start a workout log | `idempotency_key` in the body (unique per player), or reuse of the in-progress log |
| Log a set | `PUT /player/workout-logs/{log}/sets` upserts on `(exercise_log_id, set_number)` |
| Complete a workout | Safe to repeat. The second call returns 200 with `meta.newly_completed=false`. |
| Assign a program | Unique `(program, player, start_date)`. Re-assigning returns or reactivates the existing assignment. |
| Direct conversation | `POST /conversations {user_id}` returns 201 when created and 200 when it already exists |
| Record a manual payment | `Idempotency-Key` header. A replay returns 200 with `replayed: true`. The same key on a different invoice returns 422. |
| Webhooks | `(provider, event_id)` is unique. Duplicates return 200 and do nothing (unless the earlier attempt failed). |

---

## Webhooks

```
POST /api/v1/webhooks/{provider}        # provider = [a-z]+, currently: stripe
```

- No authentication. The **signature is verified**: Stripe uses an HMAC-SHA256 of `t.payload` from the `Stripe-Signature` header, compared in constant time, with a tolerance of `STRIPE_WEBHOOK_TOLERANCE` (300 s by default). An invalid or stale signature returns **400**.
- The event is stored in `webhook_events` (payload scrubbed of card, email, phone and address data) and processed by the queued `ProcessWebhookEvent` job, which locks the row so each event is handled exactly once.
- Handled Stripe events:

| Event | Effect |
|---|---|
| `checkout.session.completed`, `checkout.session.async_payment_succeeded` | Record the payment and activate the membership, or grant marketplace access |
| `invoice.paid` | First payment or renewal (creates a renewal invoice, extends the period) |
| `invoice.payment_failed` | Membership moves to `past_due` and `payment.failed` is notified |
| `charge.refunded` | Records the refund difference |
| `customer.subscription.updated` | Syncs cancel_at_period_end, period end and status |
| `customer.subscription.deleted` | Cancels the membership |

- Point the Stripe dashboard webhook at `https://<api-host>/api/v1/webhooks/stripe` and set `STRIPE_WEBHOOK_SECRET`. A queue worker must be running. More detail is in [modules/billing.md](modules/billing.md#webhooks).

---

## OpenAPI and Swagger UI

| What | Where |
|---|---|
| Spec file (OpenAPI 3.1) | [`docs/openapi.json`](openapi.json) (monorepo root) |
| Served spec | `GET /api/v1/docs/openapi.json`. Public outside production; requires `auth:sanctum` in production. |
| Swagger UI | `backend/public/api-docs.html`, served at `http://127.0.0.1:8000/api-docs.html`. It loads the spec from `/api/v1/docs/openapi.json` and uses Swagger UI from the jsDelivr CDN. |
| Regenerate | `cd backend && php artisan fitcoach:openapi` (options: `--output=path`) |

The generator (`App\Support\OpenApi\OpenApiGenerator`) walks the `api/v1` routes and FormRequest rules. Each operation carries vendor extensions:

| Extension | Content |
|---|---|
| `x-permissions` | The `permission:` middleware keys |
| `x-feature` | The `feature:` flags |
| `x-controller` | The controller method |
| `x-form-request` | The validating FormRequest |

Regenerate the spec after you change routes or requests.

In Swagger UI, click **Authorize** and paste a token from `POST /auth/login` to try authenticated endpoints. Super admins can add an `X-Gym-Id` header through a browser extension or a tool such as Postman or curl.

---

## Endpoint index

Generated from `docs/openapi.json`. All paths are relative to `/api/v1`.

- **Permission:** the `permission:` middleware keys. "any authenticated tenant user" means `auth:sanctum` + `tenant` only.
- **Feature:** the module flag that must be enabled for the gym.
- **Super admin:** routes behind the gate `admin.platform`.
- **`players.*` + `PlayerPolicy`:** routes checked in the controller or policy: `players.view`/`players.view_all` to read, `players.update`/`delete`/`assign_coach` to change. Coaches also need the player to be assigned to them.
- For multi-method rows, the permission applies to every listed method.
- Every route in the Admin, Coach and Player sections also requires `auth:sanctum`, `tenant` and the portal permission. For per-method differences (for example `workouts.view` versus `workouts.create`), the spec lists each operation separately, and so does this table where they differ.

### Auth & account

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Auth | POST | `/auth/email/resend` | bearer token |  |
| Auth | POST | `/auth/forgot-password` | public |  |
| Auth | POST | `/auth/login` | public |  |
| Auth | POST | `/auth/logout` | bearer token |  |
| Auth | GET | `/auth/me` | bearer token |  |
| Auth | PUT | `/auth/password` | bearer token |  |
| Auth | POST | `/auth/profile` | bearer token |  |
| Auth | POST | `/auth/register` | public |  |
| Auth | POST | `/auth/reset-password` | public |  |
| Auth | GET DELETE | `/auth/sessions` | bearer token |  |
| Auth | DELETE | `/auth/sessions/{id}` | bearer token |  |
| Auth | GET | `/auth/verify-email/{id}/{hash}` | public |  |

### Public

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Blog | GET | `/public/blog/categories` | public | `cms` |
| Blog | GET | `/public/blog/posts` | public | `cms` |
| Blog | GET | `/public/blog/posts/{slug}` | public | `cms` |
| Blog | GET | `/public/blog/tags` | public | `cms` |
| Body Map | GET | `/public/body-map` | public |  |
| Body Map | GET | `/public/body-map/regions/{idOrSlug}/exercises` | public |  |
| Bootstrap | GET | `/public/bootstrap` | public |  |
| Coaches | GET | `/public/coaches` | public | `cms` |
| Coaches | GET | `/public/coaches/{slug}` | public | `cms` |
| Contact | POST | `/public/contact` | public | `cms` |
| Equipment | GET | `/public/equipment` | public |  |
| Exercise Categories | GET | `/public/exercise-categories` | public |  |
| Exercise Filters | GET | `/public/exercise-filters` | public |  |
| Exercises | GET | `/public/exercises` | public |  |
| Exercises | GET | `/public/exercises/{idOrSlug}` | public |  |
| Faqs | GET | `/public/faqs` | public | `cms` |
| Membership Plans | GET | `/public/membership-plans` | public |  |
| Muscles | GET | `/public/muscles` | public |  |
| Muscles | GET | `/public/muscles/{idOrSlug}` | public |  |
| Muscles | GET | `/public/muscles/{idOrSlug}/exercises` | public |  |
| Navigation | GET | `/public/navigation` | public | `cms` |
| Pages | GET | `/public/pages/{slug}` | public | `cms` |
| Programs | GET | `/public/programs` | public | `marketplace` |
| Programs | GET | `/public/programs/{slug}` | public | `marketplace` |
| Programs | GET | `/public/programs/{slug}/reviews` | public | `marketplace` |
| Seo | GET | `/public/seo/robots.txt` | public |  |
| Seo | GET | `/public/seo/sitemap.xml` | public |  |

### Shared (any portal)

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Announcements | GET POST | `/announcements` | `announcements.send` |  |
| Announcements | GET PUT DELETE | `/announcements/{announcement}` | `announcements.send` |  |
| Announcements | GET | `/announcements/{announcement}/recipients-count` | `announcements.send` |  |
| Announcements | POST | `/announcements/{announcement}/send` | `announcements.send` |  |
| Appointment Types | GET | `/appointment-types` | any authenticated tenant user |  |
| Body Map | GET | `/body-map` | any authenticated tenant user |  |
| Body Map | GET | `/body-map/regions/{idOrSlug}/exercises` | any authenticated tenant user |  |
| Body Regions | GET | `/body-regions` | any authenticated tenant user |  |
| Conversations | GET POST | `/conversations` | `messages.use` | `messaging` |
| Conversations | POST | `/conversations/group` | `messages.use` | `messaging` |
| Conversations | GET PATCH | `/conversations/{conversation}` | `messages.use` | `messaging` |
| Conversations | GET POST | `/conversations/{conversation}/messages` | `messages.use` | `messaging` |
| Conversations | POST | `/conversations/{conversation}/mute` | `messages.use` | `messaging` |
| Conversations | POST | `/conversations/{conversation}/participants` | `messages.use` | `messaging` |
| Conversations | DELETE | `/conversations/{conversation}/participants/{userId}` | `messages.use` | `messaging` |
| Conversations | POST | `/conversations/{conversation}/read` | `messages.use` | `messaging` |
| Coupons | POST | `/coupons/validate` | any authenticated tenant user | `payments` |
| Equipment | GET | `/equipment` | any authenticated tenant user |  |
| Exercise Categories | GET | `/exercise-categories` | any authenticated tenant user |  |
| Exercise Filters | GET | `/exercise-filters` | any authenticated tenant user |  |
| Exercises | GET | `/exercises` | any authenticated tenant user |  |
| Exercises | GET | `/exercises/{idOrSlug}` | any authenticated tenant user |  |
| Food Categories | GET | `/food-categories` | any authenticated tenant user | `nutrition` |
| Foods | GET | `/foods` | any authenticated tenant user | `nutrition` |
| Foods | GET | `/foods/{id}` | any authenticated tenant user | `nutrition` |
| Leaderboards | GET | `/leaderboards` | any authenticated tenant user | `gamification` |
| Leaderboards | GET | `/leaderboards/boards` | any authenticated tenant user | `gamification` |
| Lookups | GET | `/lookups` | any authenticated tenant user |  |
| Movement Patterns | GET | `/movement-patterns` | any authenticated tenant user |  |
| Muscles | GET | `/muscles` | any authenticated tenant user |  |
| Muscles | GET | `/muscles/{idOrSlug}` | any authenticated tenant user |  |
| Muscles | GET | `/muscles/{idOrSlug}/exercises` | any authenticated tenant user |  |
| Notifications | GET | `/notifications` | any authenticated tenant user |  |
| Notifications | GET PUT | `/notifications/preferences` | any authenticated tenant user |  |
| Notifications | POST | `/notifications/read-all` | any authenticated tenant user |  |
| Notifications | GET | `/notifications/unread-count` | any authenticated tenant user |  |
| Notifications | DELETE | `/notifications/{id}` | any authenticated tenant user |  |
| Notifications | POST | `/notifications/{id}/read` | any authenticated tenant user |  |
| Push | GET | `/push/config` | any authenticated tenant user |  |
| Push | GET POST | `/push/subscriptions` | any authenticated tenant user |  |
| Push | DELETE | `/push/subscriptions/{id}` | any authenticated tenant user |  |
| Push | POST | `/push/unsubscribe` | any authenticated tenant user |  |
| Serving Units | GET | `/serving-units` | any authenticated tenant user | `nutrition` |

### Admin

Every route below also requires `portal.admin` (not repeated in the table).

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Appointment Types | GET POST | `/admin/appointment-types` | `lookups.manage` |  |
| Appointment Types | GET PUT PATCH DELETE | `/admin/appointment-types/{appointmentType}` | `lookups.manage` |  |
| Audit Logs | GET | `/admin/audit-logs` | `audit.view` |  |
| Audit Logs | GET | `/admin/audit-logs/{id}` | `audit.view` |  |
| Badges | GET POST | `/admin/badges` | `gamification.manage` | `gamification` |
| Badges | GET PUT DELETE | `/admin/badges/{id}` | `gamification.manage` | `gamification` |
| Billing | GET | `/admin/billing/summary` | `reports.view` | `payments` |
| Body Regions | GET POST | `/admin/body-regions` | `muscles.manage` |  |
| Body Regions | POST | `/admin/body-regions/reorder` | `muscles.manage` |  |
| Body Regions | GET PUT PATCH POST DELETE | `/admin/body-regions/{id}` | `muscles.manage` |  |
| Body Regions | PUT | `/admin/body-regions/{id}/muscles` | `muscles.manage` |  |
| Challenges | GET POST | `/admin/challenges` | `gamification.manage`, `challenges.manage` | `challenges` |
| Challenges | GET PUT POST DELETE | `/admin/challenges/{id}` | `gamification.manage`, `challenges.manage` | `challenges` |
| Challenges | POST | `/admin/challenges/{id}/finalize` | `gamification.manage`, `challenges.manage` | `challenges` |
| Challenges | POST | `/admin/challenges/{id}/invite` | `gamification.manage`, `challenges.manage` | `challenges` |
| Challenges | DELETE | `/admin/challenges/{id}/participants/{playerId}` | `gamification.manage`, `challenges.manage` | `challenges` |
| Challenges | POST | `/admin/challenges/{id}/progress` | `gamification.manage`, `challenges.manage` | `challenges` |
| Class Bookings | PATCH | `/admin/class-bookings/{booking}` | `classes.manage` | `classes` |
| Class Sessions | PATCH | `/admin/class-sessions/{session}` | `classes.manage` | `classes` |
| Class Sessions | GET | `/admin/class-sessions/{session}/bookings` | `classes.manage` | `classes` |
| Classes | GET POST | `/admin/classes` | `classes.manage` | `classes` |
| Classes | GET PUT PATCH DELETE | `/admin/classes/{class}` | `classes.manage` | `classes` |
| Classes | GET POST | `/admin/classes/{class}/sessions` | `classes.manage` | `classes` |
| Classes | POST | `/admin/classes/{class}/sessions/generate` | `classes.manage` | `classes` |
| Cms | GET POST | `/admin/cms/blog-categories` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/blog-categories/reorder` | `cms.manage` | `cms` |
| Cms | GET PUT DELETE | `/admin/cms/blog-categories/{id}` | `cms.manage` | `cms` |
| Cms | GET POST | `/admin/cms/blog-tags` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/blog-tags/reorder` | `cms.manage` | `cms` |
| Cms | GET PUT DELETE | `/admin/cms/blog-tags/{id}` | `cms.manage` | `cms` |
| Cms | GET POST | `/admin/cms/blog/posts` | `cms.manage` | `cms` |
| Cms | GET PUT PATCH DELETE | `/admin/cms/blog/posts/{post}` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/blog/posts/{post}/restore` | `cms.manage` | `cms` |
| Cms | GET POST | `/admin/cms/faq-categories` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/faq-categories/reorder` | `cms.manage` | `cms` |
| Cms | GET PUT DELETE | `/admin/cms/faq-categories/{id}` | `cms.manage` | `cms` |
| Cms | GET POST | `/admin/cms/faqs` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/faqs/reorder` | `cms.manage` | `cms` |
| Cms | GET PUT PATCH DELETE | `/admin/cms/faqs/{faq}` | `cms.manage` | `cms` |
| Cms | GET | `/admin/cms/messages` | `cms.manage` | `cms` |
| Cms | GET PATCH DELETE | `/admin/cms/messages/{message}` | `cms.manage` | `cms` |
| Cms | GET POST | `/admin/cms/pages` | `cms.manage` | `cms` |
| Cms | GET PUT PATCH DELETE | `/admin/cms/pages/{page}` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/pages/{page}/duplicate` | `cms.manage` | `cms` |
| Cms | GET | `/admin/cms/pages/{page}/preview` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/pages/{page}/restore` | `cms.manage` | `cms` |
| Cms | POST | `/admin/cms/pages/{page}/sections/reorder` | `cms.manage` | `cms` |
| Cms | GET | `/admin/cms/section-types` | `cms.manage` | `cms` |
| Coaches | GET | `/admin/coaches` | `coaches.view` |  |
| Coaches | POST | `/admin/coaches` | `coaches.create` |  |
| Coaches | GET | `/admin/coaches/{coach}` | `coaches.view` |  |
| Coaches | PUT PATCH | `/admin/coaches/{coach}` | `coaches.update` |  |
| Coaches | DELETE | `/admin/coaches/{coach}` | `coaches.delete` |  |
| Coaches | POST | `/admin/coaches/{coach}/activate` | `coaches.update` |  |
| Coaches | POST | `/admin/coaches/{coach}/avatar` | `coaches.update` |  |
| Coaches | POST | `/admin/coaches/{coach}/invite` | `coaches.update` |  |
| Coaches | GET | `/admin/coaches/{coach}/players` | `coaches.view` |  |
| Coaches | POST | `/admin/coaches/{coach}/restore` | `coaches.delete` |  |
| Coaches | POST | `/admin/coaches/{coach}/suspend` | `coaches.update` |  |
| Coupons | GET POST | `/admin/coupons` | `coupons.manage` | `payments` |
| Coupons | GET PUT DELETE | `/admin/coupons/{id}` | `coupons.manage` | `payments` |
| Custom Fields | GET POST | `/admin/custom-fields` | `custom_fields.manage` |  |
| Custom Fields | GET | `/admin/custom-fields/definitions/{entity}` | — |  |
| Custom Fields | POST | `/admin/custom-fields/reorder` | `custom_fields.manage` |  |
| Custom Fields | GET PUT PATCH DELETE | `/admin/custom-fields/{customField}` | `custom_fields.manage` |  |
| Dashboard | GET | `/admin/dashboard` | `dashboard.admin` |  |
| Equipment | GET POST | `/admin/equipment` | `equipment.manage` |  |
| Equipment | POST | `/admin/equipment/reorder` | `equipment.manage` |  |
| Equipment | GET PUT PATCH POST DELETE | `/admin/equipment/{id}` | `equipment.manage` |  |
| Equipment | POST | `/admin/equipment/{id}/restore` | `equipment.manage` |  |
| Exercise Categories | GET POST | `/admin/exercise-categories` | `categories.manage` |  |
| Exercise Categories | POST | `/admin/exercise-categories/reorder` | `categories.manage` |  |
| Exercise Categories | GET PUT PATCH POST DELETE | `/admin/exercise-categories/{id}` | `categories.manage` |  |
| Exercise Categories | POST | `/admin/exercise-categories/{id}/restore` | `categories.manage` |  |
| Exercises | GET | `/admin/exercises` | `exercises.view` |  |
| Exercises | POST | `/admin/exercises` | `exercises.create` |  |
| Exercises | GET | `/admin/exercises/{exercise}` | `exercises.view` |  |
| Exercises | PUT PATCH POST | `/admin/exercises/{exercise}` | `exercises.update` |  |
| Exercises | DELETE | `/admin/exercises/{exercise}` | `exercises.delete` |  |
| Exercises | POST | `/admin/exercises/{exercise}/archive` | `exercises.update` |  |
| Exercises | POST | `/admin/exercises/{exercise}/duplicate` | `exercises.create` |  |
| Exercises | GET | `/admin/exercises/{exercise}/media` | `exercises.view` |  |
| Exercises | POST | `/admin/exercises/{exercise}/media` | `exercises.update` |  |
| Exercises | POST | `/admin/exercises/{exercise}/media/reorder` | `exercises.update` |  |
| Exercises | PUT PATCH POST DELETE | `/admin/exercises/{exercise}/media/{media}` | `exercises.update` |  |
| Exercises | PUT | `/admin/exercises/{exercise}/relations` | `exercises.update` |  |
| Exercises | POST | `/admin/exercises/{exercise}/restore` | `exercises.delete` |  |
| Exercises | POST | `/admin/exercises/{exercise}/unarchive` | `exercises.update` |  |
| Experience Levels | GET POST | `/admin/experience-levels` | `lookups.manage` |  |
| Experience Levels | POST | `/admin/experience-levels/reorder` | `lookups.manage` |  |
| Experience Levels | GET PUT PATCH DELETE | `/admin/experience-levels/{id}` | `lookups.manage` |  |
| Experience Levels | POST | `/admin/experience-levels/{id}/restore` | `lookups.manage` |  |
| Features | GET | `/admin/features` | `features.manage` |  |
| Features | PUT PATCH | `/admin/features/{feature}` | `features.manage` |  |
| Food Categories | GET POST | `/admin/food-categories` | `foods.manage` | `nutrition` |
| Food Categories | GET PUT DELETE | `/admin/food-categories/{foodCategory}` | `foods.manage` | `nutrition` |
| Foods | GET POST | `/admin/foods` | `foods.manage` | `nutrition` |
| Foods | GET PUT DELETE | `/admin/foods/{food}` | `foods.manage` | `nutrition` |
| Foods | POST | `/admin/foods/{id}/restore` | `foods.manage` | `nutrition` |
| Gyms | GET POST | `/admin/gyms` | super admin (gate `admin.platform`) |  |
| Gyms | GET PUT PATCH DELETE | `/admin/gyms/{gym}` | super admin (gate `admin.platform`) |  |
| Gyms | POST | `/admin/gyms/{gym}/activate` | super admin (gate `admin.platform`) |  |
| Gyms | GET PUT | `/admin/gyms/{gym}/features` | super admin (gate `admin.platform`) |  |
| Gyms | POST DELETE | `/admin/gyms/{gym}/media/{type}` | super admin (gate `admin.platform`) |  |
| Gyms | POST | `/admin/gyms/{gym}/restore` | super admin (gate `admin.platform`) |  |
| Gyms | GET PUT | `/admin/gyms/{gym}/subscription` | super admin (gate `admin.platform`) |  |
| Gyms | POST | `/admin/gyms/{gym}/suspend` | super admin (gate `admin.platform`) |  |
| Integrations | GET | `/admin/integrations` | `integrations.manage` |  |
| Integrations | GET PUT | `/admin/integrations/{key}` | `integrations.manage` |  |
| Integrations | DELETE | `/admin/integrations/{key}/credentials` | `integrations.manage` |  |
| Integrations | POST | `/admin/integrations/{key}/test` | `integrations.manage` |  |
| Invoices | GET | `/admin/invoices` | `payments.view` | `payments` |
| Invoices | POST | `/admin/invoices` | `invoices.manage` | `payments` |
| Invoices | GET | `/admin/invoices/{id}` | `payments.view` | `payments` |
| Invoices | PUT DELETE | `/admin/invoices/{id}` | `invoices.manage` | `payments` |
| Invoices | POST | `/admin/invoices/{id}/finalize` | `invoices.manage` | `payments` |
| Invoices | POST | `/admin/invoices/{id}/payments` | `payments.record` | `payments` |
| Invoices | GET | `/admin/invoices/{id}/print` | `payments.view` | `payments` |
| Invoices | POST | `/admin/invoices/{id}/uncollectible` | `invoices.manage` | `payments` |
| Invoices | POST | `/admin/invoices/{id}/void` | `invoices.manage` | `payments` |
| Leaderboards | GET POST | `/admin/leaderboards` | `gamification.manage` | `gamification` |
| Leaderboards | GET PUT DELETE | `/admin/leaderboards/{id}` | `gamification.manage` | `gamification` |
| Levels | GET POST | `/admin/levels` | `gamification.manage` | `gamification` |
| Levels | GET PUT DELETE | `/admin/levels/{id}` | `gamification.manage` | `gamification` |
| Marketplace | GET | `/admin/marketplace/listings` | `cms.manage` | `marketplace` |
| Marketplace | POST | `/admin/marketplace/listings/{listing}/moderate` | `cms.manage` | `marketplace` |
| Marketplace | GET POST | `/admin/marketplace/payouts` | `cms.manage` | `marketplace` |
| Marketplace | PUT | `/admin/marketplace/payouts/{payout}` | `cms.manage` | `marketplace` |
| Marketplace | GET | `/admin/marketplace/purchases` | `cms.manage` | `marketplace` |
| Marketplace | POST | `/admin/marketplace/purchases/{purchase}/confirm` | `cms.manage` | `marketplace` |
| Marketplace | POST | `/admin/marketplace/purchases/{purchase}/refund` | `cms.manage` | `marketplace` |
| Marketplace | GET | `/admin/marketplace/reviews` | `cms.manage` | `marketplace` |
| Marketplace | POST | `/admin/marketplace/reviews/{review}/moderate` | `cms.manage` | `marketplace` |
| Measurement Types | GET POST | `/admin/measurement-types` | `lookups.manage` |  |
| Measurement Types | POST | `/admin/measurement-types/reorder` | `lookups.manage` |  |
| Measurement Types | POST | `/admin/measurement-types/{id}/restore` | `lookups.manage` |  |
| Measurement Types | GET PUT PATCH DELETE | `/admin/measurement-types/{measurementType}` | `lookups.manage` |  |
| Membership Plans | POST | `/admin/membership-plans` | `memberships.manage` | `payments` |
| Membership Plans | GET | `/admin/membership-plans` | `memberships.view` | `payments` |
| Membership Plans | POST | `/admin/membership-plans/reorder` | `memberships.manage` | `payments` |
| Membership Plans | PUT DELETE | `/admin/membership-plans/{id}` | `memberships.manage` | `payments` |
| Membership Plans | GET | `/admin/membership-plans/{id}` | `memberships.view` | `payments` |
| Membership Plans | POST | `/admin/membership-plans/{id}/restore` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships` | `memberships.manage` | `payments` |
| Memberships | GET | `/admin/memberships` | `memberships.view` | `payments` |
| Memberships | GET | `/admin/memberships/{id}` | `memberships.view` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/cancel` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/change-plan` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/extend` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/pause` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/renew` | `memberships.manage` | `payments` |
| Memberships | POST | `/admin/memberships/{id}/resume` | `memberships.manage` | `payments` |
| Movement Patterns | GET POST | `/admin/movement-patterns` | `categories.manage` |  |
| Movement Patterns | POST | `/admin/movement-patterns/reorder` | `categories.manage` |  |
| Movement Patterns | GET PUT PATCH POST DELETE | `/admin/movement-patterns/{id}` | `categories.manage` |  |
| Movement Patterns | POST | `/admin/movement-patterns/{id}/restore` | `categories.manage` |  |
| Muscle Groups | GET POST | `/admin/muscle-groups` | `muscles.manage` |  |
| Muscle Groups | POST | `/admin/muscle-groups/reorder` | `muscles.manage` |  |
| Muscle Groups | GET PUT PATCH POST DELETE | `/admin/muscle-groups/{id}` | `muscles.manage` |  |
| Muscle Groups | POST | `/admin/muscle-groups/{id}/restore` | `muscles.manage` |  |
| My Gym | GET | `/admin/my-gym` | `gyms.view` |  |
| My Gym | PUT PATCH | `/admin/my-gym` | `gyms.update` |  |
| My Gym | POST DELETE | `/admin/my-gym/media/{type}` | `branding.manage` |  |
| My Gym | GET | `/admin/my-gym/onboarding` | `gyms.view` |  |
| Notification Templates | GET POST | `/admin/notification-templates` | `notifications.manage` |  |
| Notification Templates | GET | `/admin/notification-templates/events` | `notifications.manage` |  |
| Notification Templates | POST | `/admin/notification-templates/preview` | `notifications.manage` |  |
| Notification Templates | GET PUT DELETE | `/admin/notification-templates/{notificationTemplate}` | `notifications.manage` |  |
| Notification Templates | POST | `/admin/notification-templates/{notificationTemplate}/customize` | `notifications.manage` |  |
| Notification Templates | GET | `/admin/notification-templates/{notificationTemplate}/preview` | `notifications.manage` |  |
| Notification Templates | POST | `/admin/notification-templates/{notificationTemplate}/reset` | `notifications.manage` |  |
| Payments | GET | `/admin/payments` | `payments.view` | `payments` |
| Payments | GET | `/admin/payments/{id}` | `payments.view` | `payments` |
| Payments | POST | `/admin/payments/{id}/refund` | `payments.refund` | `payments` |
| Permissions | GET | `/admin/permissions` | `roles.manage` |  |
| Platform Plans | GET POST | `/admin/platform-plans` | super admin (gate `admin.platform`) |  |
| Platform Plans | GET PUT DELETE | `/admin/platform-plans/{id}` | super admin (gate `admin.platform`) |  |
| Players | GET POST | `/admin/players` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/bulk` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/admin/players/export` | `players.export` |  |
| Players | POST | `/admin/players/import` | `players.import` |  |
| Players | GET | `/admin/players/import/template` | `players.import` |  |
| Players | GET | `/admin/players/import/{import}` | `players.import` |  |
| Players | GET PUT PATCH DELETE | `/admin/players/{player}` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/{player}/activate` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/admin/players/{player}/activity` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/{player}/avatar` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | PUT | `/admin/players/{player}/coach` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET POST | `/admin/players/{player}/goals` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET PUT PATCH DELETE | `/admin/players/{player}/goals/{goal}` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/{player}/invite` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/{player}/restore` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/admin/players/{player}/suspend` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Point Rules | GET POST | `/admin/point-rules` | `gamification.manage` | `gamification` |
| Point Rules | GET PUT DELETE | `/admin/point-rules/{id}` | `gamification.manage` | `gamification` |
| Programs | GET | `/admin/programs` | `programs.view` | `programs` |
| Programs | POST | `/admin/programs` | `programs.create` | `programs` |
| Programs | GET | `/admin/programs/{program}` | `programs.view` | `programs` |
| Programs | PUT | `/admin/programs/{program}` | `programs.update` | `programs` |
| Programs | DELETE | `/admin/programs/{program}` | `programs.delete` | `programs` |
| Programs | POST | `/admin/programs/{program}/archive` | `programs.update` | `programs` |
| Programs | POST | `/admin/programs/{program}/assign` | `programs.assign` | `programs` |
| Programs | POST | `/admin/programs/{program}/duplicate` | `programs.create` | `programs` |
| Programs | POST | `/admin/programs/{program}/publish` | `programs.update` | `programs` |
| Programs | POST | `/admin/programs/{program}/restore` | `programs.update` | `programs` |
| Programs | POST | `/admin/programs/{program}/weeks` | `programs.update` | `programs` |
| Programs | POST | `/admin/programs/{program}/weeks/{week}/copy` | `programs.update` | `programs` |
| Reports | GET | `/admin/reports/memberships` | `reports.view` | `payments` |
| Reports | GET | `/admin/reports/payments/export` | `reports.export` | `payments` |
| Reports | GET | `/admin/reports/revenue` | `reports.view` | `payments` |
| Role Templates | GET POST | `/admin/role-templates` | super admin (gate `admin.platform`) |  |
| Role Templates | GET PUT PATCH DELETE | `/admin/role-templates/{role}` | super admin (gate `admin.platform`) |  |
| Role Templates | POST | `/admin/role-templates/{role}/duplicate` | super admin (gate `admin.platform`) |  |
| Roles | GET POST | `/admin/roles` | `roles.manage` |  |
| Roles | GET PUT PATCH DELETE | `/admin/roles/{role}` | `roles.manage` |  |
| Roles | POST | `/admin/roles/{role}/duplicate` | `roles.manage` |  |
| Serving Units | GET POST | `/admin/serving-units` | `foods.manage` | `nutrition` |
| Serving Units | GET PUT DELETE | `/admin/serving-units/{servingUnit}` | `foods.manage` | `nutrition` |
| Settings | GET PUT | `/admin/settings` | `settings.manage` |  |
| Settings | POST | `/admin/settings/reset` | `settings.manage` |  |
| System | GET | `/admin/system/health` | `system.health` |  |
| Training Goals | GET POST | `/admin/training-goals` | `lookups.manage` |  |
| Training Goals | POST | `/admin/training-goals/reorder` | `lookups.manage` |  |
| Training Goals | GET PUT PATCH DELETE | `/admin/training-goals/{id}` | `lookups.manage` |  |
| Training Goals | POST | `/admin/training-goals/{id}/restore` | `lookups.manage` |  |
| Users | GET | `/admin/users` | `users.view` |  |
| Users | GET | `/admin/users/{user}` | `users.view` |  |
| Users | POST | `/admin/users/{user}/activate` | `users.update` |  |
| Users | PUT | `/admin/users/{user}/roles` | `roles.manage` + `users.update` |  |
| Users | POST | `/admin/users/{user}/suspend` | `users.update` |  |
| Workout Templates | GET | `/admin/workout-templates` | `workouts.view` | `training` |
| Workout Templates | POST | `/admin/workout-templates` | `workouts.create` | `training` |
| Workout Templates | GET | `/admin/workout-templates/{workout}` | `workouts.view` | `training` |
| Workout Templates | PUT | `/admin/workout-templates/{workout}` | `workouts.update` | `training` |
| Workout Templates | DELETE | `/admin/workout-templates/{workout}` | `workouts.delete` | `training` |
| Workout Templates | POST | `/admin/workout-templates/{workout}/archive` | `workouts.update` | `training` |
| Workout Templates | POST | `/admin/workout-templates/{workout}/assign` | `workouts.assign` | `training` |
| Workout Templates | POST | `/admin/workout-templates/{workout}/convert` | `workouts.create` | `training` |
| Workout Templates | POST | `/admin/workout-templates/{workout}/duplicate` | `workouts.create` | `training` |
| Workout Templates | POST | `/admin/workout-templates/{workout}/restore` | `workouts.update` | `training` |

### Coach

Every route below also requires `portal.coach` (not repeated in the table).

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Ai | GET POST | `/coach/ai/drafts` | own drafts only | `ai` |
| Ai | GET | `/coach/ai/drafts/{draft}` | own drafts only | `ai` |
| Ai | POST | `/coach/ai/drafts/{draft}/accept` | own drafts only | `ai` |
| Ai | POST | `/coach/ai/drafts/{draft}/discard` | own drafts only | `ai` |
| Alerts | GET | `/coach/alerts` | `players.view` |  |
| Appointments | GET POST | `/coach/appointments` | `appointments.manage` | `calendar` |
| Appointments | GET PUT PATCH DELETE | `/coach/appointments/{appointment}` | `appointments.manage` | `calendar` |
| Appointments | PATCH | `/coach/appointments/{appointment}/status` | `appointments.manage` | `calendar` |
| Assignments | GET | `/coach/assignments/{assignment}` | `programs.assign` | `training` |
| Assignments | POST | `/coach/assignments/{assignment}/cancel` | `programs.assign` | `training` |
| Assignments | POST | `/coach/assignments/{assignment}/pause` | `programs.assign` | `training` |
| Assignments | POST | `/coach/assignments/{assignment}/replace` | `programs.assign` | `training` |
| Assignments | POST | `/coach/assignments/{assignment}/resume` | `programs.assign` | `training` |
| Calendar | GET | `/coach/calendar` | `calendar.view` | `calendar` |
| Challenges | GET POST | `/coach/challenges` | `challenges.manage` | `challenges` |
| Challenges | GET PUT POST DELETE | `/coach/challenges/{id}` | `challenges.manage` | `challenges` |
| Challenges | POST | `/coach/challenges/{id}/finalize` | `challenges.manage` | `challenges` |
| Challenges | POST | `/coach/challenges/{id}/invite` | `challenges.manage` | `challenges` |
| Challenges | POST | `/coach/challenges/{id}/progress` | `challenges.manage` | `challenges` |
| Check In Assignments | DELETE | `/coach/check-in-assignments/{assignment}` | `checkins.manage` | `checkins` |
| Check In Forms | GET POST | `/coach/check-in-forms` | `checkins.manage` | `checkins` |
| Check In Forms | GET PUT PATCH DELETE | `/coach/check-in-forms/{checkInForm}` | `checkins.manage` | `checkins` |
| Check In Forms | POST | `/coach/check-in-forms/{checkInForm}/assign` | `checkins.manage` | `checkins` |
| Check In Forms | GET | `/coach/check-in-forms/{checkInForm}/assignments` | `checkins.manage` | `checkins` |
| Check In Forms | POST | `/coach/check-in-forms/{checkInForm}/duplicate` | `checkins.manage` | `checkins` |
| Check In Forms | POST | `/coach/check-in-forms/{checkInForm}/reorder` | `checkins.manage` | `checkins` |
| Check Ins | GET | `/coach/check-ins` | `checkins.view` | `checkins` |
| Check Ins | GET | `/coach/check-ins/{checkIn}` | `checkins.view` | `checkins` |
| Check Ins | POST | `/coach/check-ins/{checkIn}/review` | `checkins.view` | `checkins` |
| Dashboard | GET | `/coach/dashboard` | — |  |
| Habit Assignments | DELETE | `/coach/habit-assignments/{assignment}` | `habits.manage` | `habits` |
| Habits | GET POST | `/coach/habits` | `habits.manage` | `habits` |
| Habits | GET PUT PATCH DELETE | `/coach/habits/{habit}` | `habits.manage` | `habits` |
| Habits | POST | `/coach/habits/{habit}/assign` | `habits.manage` | `habits` |
| Marketplace | GET POST | `/coach/marketplace/listings` | `programs.create` | `marketplace` |
| Marketplace | GET PUT PATCH DELETE | `/coach/marketplace/listings/{listing}` | `programs.create` | `marketplace` |
| Marketplace | POST | `/coach/marketplace/listings/{listing}/archive` | `programs.create` | `marketplace` |
| Marketplace | POST | `/coach/marketplace/listings/{listing}/submit` | `programs.create` | `marketplace` |
| Meal Plan Assignments | DELETE | `/coach/meal-plan-assignments/{id}` | `nutrition.manage` | `nutrition` |
| Meal Plans | GET POST | `/coach/meal-plans` | `nutrition.manage` | `nutrition` |
| Meal Plans | GET PUT DELETE | `/coach/meal-plans/{mealPlan}` | `nutrition.manage` | `nutrition` |
| Meal Plans | POST | `/coach/meal-plans/{mealPlan}/assign` | `nutrition.manage` | `nutrition` |
| Meal Plans | GET | `/coach/meal-plans/{mealPlan}/assignments` | `nutrition.manage` | `nutrition` |
| Meal Plans | POST | `/coach/meal-plans/{mealPlan}/duplicate` | `nutrition.manage` | `nutrition` |
| Players | GET POST | `/coach/players` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET PUT PATCH | `/coach/players/{player}` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | POST | `/coach/players/{player}/activate` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/coach/players/{player}/activity` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/coach/players/{player}/assignments` | `players.view` | `training` |
| Players | POST | `/coach/players/{player}/avatar` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | PUT | `/coach/players/{player}/coach` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/coach/players/{player}/daily-metrics` | `progress.view` | `recovery` |
| Players | GET | `/coach/players/{player}/exercises/{exercise}/history` | `players.view` | `training` |
| Players | GET POST | `/coach/players/{player}/goals` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET PUT PATCH DELETE | `/coach/players/{player}/goals/{goal}` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/coach/players/{player}/habits` | `progress.view` | `habits` |
| Players | GET | `/coach/players/{player}/meal-plans` | `nutrition.manage` | `nutrition` |
| Players | GET | `/coach/players/{player}/measurements` | `progress.view` | `progress` |
| Players | POST | `/coach/players/{player}/measurements` | `progress.manage` | `progress` |
| Players | GET | `/coach/players/{player}/measurements/series` | `progress.view` | `progress` |
| Players | GET | `/coach/players/{player}/measurements/summary` | `progress.view` | `progress` |
| Players | PUT DELETE | `/coach/players/{player}/measurements/{measurement}` | `progress.manage` | `progress` |
| Players | GET POST | `/coach/players/{player}/notes` | `notes.manage` |  |
| Players | GET PUT PATCH DELETE | `/coach/players/{player}/notes/{note}` | `notes.manage` |  |
| Players | GET POST | `/coach/players/{player}/nutrition-targets` | `nutrition.manage` | `nutrition` |
| Players | GET | `/coach/players/{player}/nutrition/day` | `nutrition.manage` | `nutrition` |
| Players | GET | `/coach/players/{player}/nutrition/summary` | `nutrition.manage` | `nutrition` |
| Players | GET | `/coach/players/{player}/progress-photos` | `photos.view` | `progress` |
| Players | GET | `/coach/players/{player}/progress-photos/compare` | `photos.view` | `progress` |
| Players | GET | `/coach/players/{player}/progress-photos/{photo}` | `photos.view` | `progress` |
| Players | GET | `/coach/players/{player}/recovery` | `progress.view` | `recovery` |
| Players | GET | `/coach/players/{player}/recovery/trend` | `progress.view` | `recovery` |
| Players | GET | `/coach/players/{player}/scheduled-workouts` | `players.view` | `training` |
| Players | GET | `/coach/players/{player}/stats/compliance` | `players.view` | `training` |
| Players | GET | `/coach/players/{player}/stats/volume` | `players.view` | `training` |
| Players | GET | `/coach/players/{player}/streaks` | `progress.view` | `progress` |
| Players | POST | `/coach/players/{player}/suspend` | `players.*` + `PlayerPolicy` (see [PERMISSIONS](PERMISSIONS.md)) |  |
| Players | GET | `/coach/players/{player}/training` | `players.view` | `training` |
| Players | GET | `/coach/players/{player}/workout-logs` | `players.view` | `training` |
| Players | GET | `/coach/players/{player}/workout-logs/{log}` | `players.view` | `training` |
| Programs | GET | `/coach/programs` | `programs.view` | `training`, `programs` |
| Programs | POST | `/coach/programs` | `programs.create` | `training`, `programs` |
| Programs | GET | `/coach/programs/{program}` | `programs.view` | `training`, `programs` |
| Programs | PUT | `/coach/programs/{program}` | `programs.update` | `training`, `programs` |
| Programs | DELETE | `/coach/programs/{program}` | `programs.delete` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/archive` | `programs.update` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/assign` | `programs.assign` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/duplicate` | `programs.create` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/publish` | `programs.update` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/restore` | `programs.update` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/weeks` | `programs.update` | `training`, `programs` |
| Programs | POST | `/coach/programs/{program}/weeks/{week}/copy` | `programs.update` | `training`, `programs` |
| Progression Suggestions | GET | `/coach/progression-suggestions` | `programs.assign` | `training` |
| Progression Suggestions | POST | `/coach/progression-suggestions/{suggestion}/apply` | `programs.assign` | `training` |
| Progression Suggestions | POST | `/coach/progression-suggestions/{suggestion}/dismiss` | `programs.assign` | `training` |
| Public Profile | GET PUT | `/coach/public-profile` | — |  |
| Revenue | GET | `/coach/revenue` | `programs.create` | `marketplace` |
| Scheduled Workouts | PATCH | `/coach/scheduled-workouts/{scheduled}/reschedule` | `workouts.assign` | `training` |
| Training | GET | `/coach/training/compliance` | `players.view` | `training` |
| Workouts | GET | `/coach/workouts` | `workouts.view` | `training` |
| Workouts | POST | `/coach/workouts` | `workouts.create` | `training` |
| Workouts | GET | `/coach/workouts/{workout}` | `workouts.view` | `training` |
| Workouts | PUT | `/coach/workouts/{workout}` | `workouts.update` | `training` |
| Workouts | DELETE | `/coach/workouts/{workout}` | `workouts.delete` | `training` |
| Workouts | POST | `/coach/workouts/{workout}/archive` | `workouts.update` | `training` |
| Workouts | POST | `/coach/workouts/{workout}/assign` | `workouts.assign` | `training` |
| Workouts | POST | `/coach/workouts/{workout}/convert` | `workouts.create` | `training` |
| Workouts | POST | `/coach/workouts/{workout}/duplicate` | `workouts.create` | `training` |
| Workouts | POST | `/coach/workouts/{workout}/restore` | `workouts.update` | `training` |

### Player

Every route below also requires `portal.player` (not repeated in the table).

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Appointments | GET POST | `/player/appointments` | — | `calendar` |
| Appointments | GET | `/player/appointments/{appointment}` | — | `calendar` |
| Appointments | POST | `/player/appointments/{appointment}/cancel` | — | `calendar` |
| Calendar | GET | `/player/calendar` | — | `calendar` |
| Challenges | GET | `/player/challenges` | — | `challenges` |
| Challenges | GET | `/player/challenges/{id}` | — | `challenges` |
| Challenges | POST | `/player/challenges/{id}/join` | — | `challenges` |
| Challenges | POST | `/player/challenges/{id}/leave` | — | `challenges` |
| Check Ins | GET | `/player/check-ins` | — | `checkins` |
| Check Ins | GET | `/player/check-ins/{checkIn}` | — | `checkins` |
| Check Ins | POST | `/player/check-ins/{checkIn}/submit` | — | `checkins` |
| Checkout | POST | `/player/checkout` | — | `payments` |
| Classes | GET | `/player/classes/bookings` | — | `classes` |
| Classes | GET | `/player/classes/sessions` | — | `classes` |
| Classes | POST | `/player/classes/sessions/{session}/book` | — | `classes` |
| Classes | POST | `/player/classes/sessions/{session}/cancel` | — | `classes` |
| Daily Metrics | GET POST | `/player/daily-metrics` | — | `recovery` |
| Dashboard | GET | `/player/dashboard` | — |  |
| Exercises | GET | `/player/exercises/{exercise}/history` | `training.log` | `training` |
| Gamification | GET | `/player/gamification` | — | `gamification` |
| Gamification | PUT | `/player/gamification/privacy` | — | `gamification` |
| Gamification | GET | `/player/gamification/transactions` | — | `gamification` |
| Goals | GET POST | `/player/goals` | — | `progress` |
| Goals | GET PUT PATCH DELETE | `/player/goals/{goal}` | — | `progress` |
| Goals | POST | `/player/goals/{goal}/achieve` | — | `progress` |
| Habits | GET | `/player/habits/history` | — | `habits` |
| Habits | GET | `/player/habits/today` | — | `habits` |
| Habits | POST | `/player/habits/{assignment}/log` | — | `habits` |
| History | GET | `/player/history` | `training.log` | `training` |
| Invoices | GET | `/player/invoices` | — | `payments` |
| Invoices | GET | `/player/invoices/{id}` | — | `payments` |
| Invoices | GET | `/player/invoices/{id}/print` | — | `payments` |
| Marketplace | GET | `/player/marketplace/purchases` | — | `marketplace` |
| Marketplace | POST | `/player/marketplace/purchases/{purchase}/review` | — | `marketplace` |
| Marketplace | POST | `/player/marketplace/{listing}/purchase` | — | `marketplace` |
| Meal Plans | GET | `/player/meal-plans` | — | `nutrition` |
| Measurements | GET POST | `/player/measurements` | — | `progress` |
| Measurements | GET | `/player/measurements/series` | — | `progress` |
| Measurements | GET | `/player/measurements/summary` | — | `progress` |
| Measurements | PUT PATCH DELETE | `/player/measurements/{measurement}` | — | `progress` |
| Membership | GET | `/player/membership` | — | `payments` |
| Membership | POST | `/player/membership/cancel` | — | `payments` |
| Nutrition | GET POST | `/player/nutrition/logs` | — | `nutrition` |
| Nutrition | PUT DELETE | `/player/nutrition/logs/{log}` | — | `nutrition` |
| Nutrition | GET | `/player/nutrition/summary` | — | `nutrition` |
| Nutrition | GET | `/player/nutrition/today` | — | `nutrition` |
| Nutrition | POST | `/player/nutrition/water` | — | `nutrition` |
| Nutrition | DELETE | `/player/nutrition/water/{id}` | — | `nutrition` |
| Personal Records | GET | `/player/personal-records` | `training.log` | `training` |
| Progress Photos | POST GET | `/player/progress-photos` | — | `progress` |
| Progress Photos | GET | `/player/progress-photos/compare` | — | `progress` |
| Progress Photos | GET PUT PATCH DELETE | `/player/progress-photos/{photo}` | — | `progress` |
| Recovery | GET POST | `/player/recovery` | — | `recovery` |
| Recovery | GET | `/player/recovery/muscles` | `training.log` | `training` |
| Recovery | GET | `/player/recovery/today` | — | `recovery` |
| Recovery | GET | `/player/recovery/trend` | — | `recovery` |
| Recovery | PUT DELETE | `/player/recovery/{recoveryLog}` | — | `recovery` |
| Schedule | GET | `/player/schedule` | `training.log` | `training` |
| Scheduled Workouts | GET | `/player/scheduled-workouts/{scheduled}` | `training.log` | `training` |
| Scheduled Workouts | POST | `/player/scheduled-workouts/{scheduled}/skip` | `training.log` | `training` |
| Stats | GET | `/player/stats/compliance` | `training.log` | `training` |
| Stats | GET | `/player/stats/training-summary` | `training.log` | `training` |
| Stats | GET | `/player/stats/volume` | `training.log` | `training` |
| Streaks | GET | `/player/streaks` | — |  |
| Today | GET | `/player/today` | `training.log` | `training` |
| Workout Logs | GET POST | `/player/workout-logs` | `training.log` | `training` |
| Workout Logs | GET | `/player/workout-logs/{log}` | `training.log` | `training` |
| Workout Logs | POST | `/player/workout-logs/{log}/abandon` | `training.log` | `training` |
| Workout Logs | POST | `/player/workout-logs/{log}/complete` | `training.log` | `training` |
| Workout Logs | POST | `/player/workout-logs/{log}/exercises` | `training.log` | `training` |
| Workout Logs | POST | `/player/workout-logs/{log}/exercises/{exerciseLog}/skip` | `training.log` | `training` |
| Workout Logs | POST | `/player/workout-logs/{log}/exercises/{exerciseLog}/substitute` | `training.log` | `training` |
| Workout Logs | PUT | `/player/workout-logs/{log}/sets` | `training.log` | `training` |
| Workout Logs | DELETE | `/player/workout-logs/{log}/sets/{set}` | `training.log` | `training` |

### Me & privacy

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Consents | GET POST | `/me/consents` | any authenticated tenant user |  |
| Data Export | POST | `/me/data-export` | any authenticated tenant user |  |
| Data Exports | GET | `/me/data-exports` | any authenticated tenant user |  |
| Delete Account | POST | `/me/delete-account` | any authenticated tenant user |  |
| Measurement Types | GET | `/measurement-types` | any authenticated tenant user |  |
| Media | GET POST | `/media` | any authenticated tenant user |  |
| Media | GET | `/media/private/{media}` | public |  |
| Media | DELETE | `/media/{media}` | any authenticated tenant user |  |
| Messages | GET | `/messages/unread-count` | `messages.use` | `messaging` |
| Messages | PUT DELETE | `/messages/{message}` | `messages.use` | `messaging` |
| Messaging | GET | `/messaging/contacts` | `messages.use` | `messaging` |
| Privacy | POST | `/privacy/cancel-deletion` | public |  |
| Privacy | GET | `/privacy/exports/{export}/download` | public |  |

### Webhooks & docs

| Resource | Method | Path | Permission | Feature |
|---|---|---|---|---|
| Docs | GET | `/docs/openapi.json` | public |  |
| Webhooks | POST | `/webhooks/{provider}` | public |  |
