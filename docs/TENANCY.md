# Multi-tenancy

FitCoach hosts many gyms (tenants) in **one database**. Each tenant-owned row carries a `gym_id`. Isolation comes from a request-scoped tenant context and Eloquent global scopes that **fail closed**. This page explains the moving parts and the rules to follow.

Related: [ARCHITECTURE.md](ARCHITECTURE.md#4-request-lifecycle) · [PERMISSIONS.md](PERMISSIONS.md) · [DATABASE.md](DATABASE.md#conventions) (tenancy legend for every table).

---

## 1. The single-database `gym_id` model

| Kind | Column | Visibility | Trait |
|---|---|---|---|
| **Tenant-owned** (players, workouts, invoices, messages…) | `gym_id NOT NULL`, FK cascade on delete, indexed | Only the current gym | `App\Models\Concerns\BelongsToGym` |
| **Shared library** (exercises, muscles, equipment, categories, goals, levels, measurement types, appointment types, foods, food categories, serving units, badges, gamification levels, point rules, notification templates, custom fields) | `gym_id NULL` | `NULL` = **platform row** visible to all gyms, otherwise only that gym | `App\Models\Concerns\SharedLibrary` |
| **Child rows** (sets, pivots, sections, answers…) | No `gym_id` | Inherited through the parent FK. Always reach them through a scoped parent. | — |
| **Users** | `users.gym_id` nullable | Login identity. Super admins have no gym. | — |

Why one database: it is the simplest to operate and back up, it allows cross-gym platform reporting, and shared library content stays a single source of truth. The price is discipline: every query must run through the scopes described below.

---

## 2. `TenantContext`

`App\Support\Tenancy\TenantContext` is a **singleton** that holds the gym for the current request or job. The helper `tenant()` returns it.

| Method | Purpose |
|---|---|
| `set(?int $gymId)` | Sets the gym, **clears bypass**, and sets the spatie permission team id (so roles are evaluated per gym) |
| `id()`, `gym()`, `has()` | Read the current gym |
| `bypass(bool = true)`, `isBypassed()` | Platform mode: global scopes are **not applied**. Used for super admins without `X-Gym-Id` and for system jobs. |
| `runAs(?int $gymId, callable $cb)` | Runs a callback inside a gym and restores the previous context, including the bypass flag |
| `clear()` | Same as `set(null)` |

---

## 3. Scopes: `BelongsToGym` vs `SharedLibrary` (fail-closed)

Both traits register `App\Models\Scopes\GymScope`:

| Context state | `BelongsToGym` (shared = false) | `SharedLibrary` (shared = true) |
|---|---|---|
| Tenant set (gym 7) | `WHERE gym_id = 7` | `WHERE gym_id IS NULL OR gym_id = 7` |
| **No tenant, not bypassed** | **`WHERE 1 = 0`** (no rows) | `WHERE gym_id IS NULL` (platform rows only) |
| Bypassed (platform mode) | no filter | no filter |

On create:
- `BelongsToGym` fills `gym_id` from the context when it is empty.
- `SharedLibrary` fills it only when the attribute was not given at all. A super admin in platform mode, or code that sets `gym_id => null` explicitly, creates a **platform row**.

Ownership of shared rows: `SharedLibrary::isEditableBy($user)` lets a super admin edit anything, while a gym admin edits only rows where `gym_id` equals the current gym. Editing a platform row returns **403**, and a row from another gym is invisible (**404**). To customize platform content, a gym **duplicates** it into its own row. Exercise slugs resolve the gym row before the platform row.

**Fail closed:** if code runs without a tenant (a forgotten `runAs` in a job, an unauthenticated route), tenant-owned queries return **nothing** instead of everyone's data.

Escape hatch: `Model::withoutGymScope()` removes the scope. Use it **only** in system jobs and commands that deliberately span gyms. Re-enter the gym with `runAs` before calling domain services.

---

## 4. Middleware order: tenant before route binding

```
SetLocale → auth:sanctum → tenant (SetTenant) → SubstituteBindings → permission:… → feature:… → controller
```

`SetTenant` (alias `tenant`):
1. Returns 403 if the user is not active (suspended, or deactivated pending deletion).
2. **Super admin:** if a valid `X-Gym-Id` header names an existing gym, it calls `set(id)`. Otherwise it calls `set(null)` and `bypass()` (platform mode).
3. **Regular user:** it requires `user.gym`. If the gym is not operational (suspended or cancelled) it returns 403. Otherwise it calls `set(user.gym_id)`. A regular user **cannot** override their gym, and the header is ignored.
4. It resets cached roles and permissions on the user, so they reload for the right team.

**Route-model binding must run after the tenant is set.** Otherwise `{player}` would be resolved before the scope applies, and a foreign id could load. FitCoach handles this in layers:
- `bootstrap/app.php` prepends `SetTenant` before `SubstituteBindings` in the **middleware priority list**, so implicit bindings resolve inside the gym.
- The admin and coach-player route groups use `App\Http\Middleware\Admin\SubstituteTenantBindings`, and progress routes use `Progress\SubstituteBindingsAfterTenant`. Both run the framework binder after `tenant`. This was added before the global priority fix.
- The library, billing, messaging, nutrition and training controllers often **resolve ids by hand** (`Model::query()->findOrFail($id)`), which also accepts id-or-slug.

The result: **a record from another gym returns 404**, and the response never reveals that it exists.

---

## 5. Super admin context (`X-Gym-Id`)

| Mode | How | Behaviour |
|---|---|---|
| Platform mode | Super admin, no `X-Gym-Id` | Scopes bypassed. Platform screens (gyms, role templates, feature catalogue, platform plans, system health). Library writes create **platform rows**. `feature:` middleware does not restrict. |
| Acting in a gym | Super admin + `X-Gym-Id: 12` | Same as a gym admin of gym 12, plus `Gate::before` grants every permission. Library writes create gym rows. |

The SPA's API client adds `X-Gym-Id` when a super admin selects a gym. Some admin lists in platform mode accept `filter[gym_id]=N` or `filter[gym_id]=all` (library, audit logs, users).

---

## 6. Public gym resolution by slug

Unauthenticated website and library endpoints (`/public/*`) resolve the tenant from `?gym=<slug>` or the `X-Gym-Slug` header:

- **`ResolvePublicGym`** validates the slug format and loads the gym. An unknown or non-operational gym returns **404**. It calls `TenantContext::set($gymId)`, which never bypasses, and marks the request as public, so resources strip internal fields such as `status`, `usage_count`, `gym_id` and `can_edit`. **Without a slug**, only platform library content is visible (tenant-owned queries return nothing).
- **`RequirePublicGym`** (CMS, coaches, marketplace) additionally requires a gym (404 if none).
- `GET /public/bootstrap` returns public branding for the SPA. The SPA reads the slug from `?gym=` (remembered) or `VITE_GYM_SLUG`.
- **Registration** (`POST /auth/register`) takes a `gym` slug and creates the user and player inside that gym, if `general.registration_enabled` is on.

---

## 7. Validation: `BelongsToTenant`

Never validate foreign ids with a bare `exists:` rule. It would accept ids from other gyms.

```php
use App\Rules\BelongsToTenant;

'coach_id'      => ['nullable', BelongsToTenant::for(Coach::class)],
'player_ids'    => ['required', 'array'],
'player_ids.*'  => [BelongsToTenant::for(Player::class)],
'exercise_id'   => [BelongsToTenant::for(Exercise::class, fn ($q) => $q->where('status', 'published'))],
```

The rule queries through the model, so the **global scopes apply**. Tenant-owned models accept only current-gym ids, and shared-library models accept platform rows plus the gym's own rows. Arrays are supported, and every id must match. An optional closure adds constraints. The alternative is `Rule::exists(...)->where('gym_id', tenant()->id())`.

---

## 8. Jobs, listeners and commands

Queued jobs and scheduled commands run **without a request**, so there is no tenant. Always choose one deliberately:

| Pattern | Used by |
|---|---|
| Load the root row with `withoutGymScope()`, then `tenant()->runAs($row->gym_id, …)` | `GenerateAiDraft`, `RefreshPlayerGamification`, `SendAnnouncementJob`, `AwardActivityPoints`, `GrantMarketplaceAccessOnPayment` |
| Iterate gyms and call `runAs($gym->id, …)` for each | `checkins:generate`, `memberships:check` (`--gym=ID` for one), `challenges:finalize` |
| `tenant()->bypass()` for a cross-gym batch, then restore it | `training:mark-missed`, `announcements:send-scheduled`, `privacy:process-deletions` |

Rules:
- Pass **ids** to jobs, not models with loaded relations. Re-load them inside the job.
- Never call domain services in bypass mode when they create tenant rows. `gym_id` would not be filled. Use `runAs`.
- Webhooks (`ProcessWebhookEvent`) find the gym from `metadata.gym_id`, or from the related membership or payment.

---

## 9. Testing isolation

`tests/Concerns/CreatesTenantUsers.php` provides `makeGym()`, `adminOf($gym)`, `coachOf($gym)`, `playerOf($gym, $coachUser)`, `superAdmin()`, `actingAsUser($user)` and `inGym($gym, fn)`. Every module's tests include **wrong-tenant** cases:

```php
$gymA = $this->makeGym(); $gymB = $this->makeGym();
$playerB = $this->playerOf($gymB);
$this->actingAsUser($this->coachOf($gymA))
     ->getJson("/api/v1/coach/players/{$playerB->player->id}")
     ->assertNotFound();
```

`tests/Feature/Core/TenantBindingTest.php` checks that binding resolves inside the gym and returns 404 across gyms. The demo gym **Pulse Athletics** (`owner@pulse.test`, `coach@pulse.test`, `player@pulse.test`) exists for manual isolation checks against Iron House. See [TESTING.md](TESTING.md).

---

## 10. Pitfalls and checklist

| Pitfall | Do this instead |
|---|---|
| `exists:players,id` in a FormRequest | `BelongsToTenant::for(Player::class)` |
| Implicit `{model}` binding on a route group that resolves before `tenant` | Rely on the priority fix, add the tenant-aware binder, or resolve by hand in the controller |
| `Model::withoutGymScope()` in request code | Only in system jobs and commands, then `runAs` |
| A job that uses the context of whoever dispatched it | Pass ids and call `runAs($gymId)` in `handle()` |
| Child tables (sets, sections, answers) queried directly by id | Always reach them through their scoped parent |
| Raw `DB::table()` queries | They bypass scopes. Add `where('gym_id', tenant()->id())` explicitly, or use Eloquent. |
| A unique index on `(gym_id, slug)` for platform rows | MySQL allows several NULLs. Enforce platform uniqueness in code (the library services do). |
| Caching per gym | Include the gym id (and locale) in cache keys, as `ExerciseLibraryCache` and the settings and feature caches do |
| 403 vs 404 | Foreign-gym records return **404** (do not leak existence). A missing permission returns 403. |
| Raw `DB::` writes, imports, seeders | Set `gym_id` explicitly. Seeders use `runAs` or explicit ids. |
| Suspending a gym | Revokes all its users' tokens, and `SetTenant` blocks them on the next request |
