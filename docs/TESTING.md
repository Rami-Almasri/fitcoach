# Testing

The backend is covered by **about 218 feature tests** (PHPUnit, Laravel test runner) against a real MySQL or MariaDB database. The frontend is verified with a production build, a linter and visual checks. This page covers the layout, the helpers, how to run the tests, and what they cover.

---

## 1. Layout

```
backend/tests/
├── TestCase.php                     # RefreshDatabase + seeds platform data + Accept: application/json
├── Concerns/CreatesTenantUsers.php  # tenant/user factories (see §2)
├── Unit/                            # (empty; logic is tested through the API)
└── Feature/
    ├── Core/        AuthTest, TenantBindingTest                                   (10 tests)
    ├── Admin/       AdminGymsTest, AdminCoachesTest, AdminPlayersTest,
    │                AdminRolesUsersTest, AdminSystemTest                          (38)
    ├── Exercises/   ExerciseAdminCrudTest, ExerciseAnatomyAdminTest, ExerciseBodyMapTest,
    │                ExerciseLibraryReadTest, ExerciseLibrarySeederTest,
    │                ExerciseMediaAndCacheTest, ExercisePublicEndpointsTest
    │                (+ Concerns/BuildsExerciseLibrary)                            (24)
    ├── Training/    WorkoutBuilderTrainingTest, ProgramAssignmentTrainingTest,
    │                WorkoutExecutionTrainingTest (+ TrainingTestCase)            (27)
    ├── Progress/    ProgressMeasurementTest, ProgressPhotoTest, ProgressCheckInTest,
    │                ProgressHabitRecoveryTest, ProgressSchedulingTest,
    │                ProgressDashboardAlertTest (+ Concerns/ProgressFixtures)     (28)
    ├── Comms/       CommsMessagingTest, CommsNotificationTest, CommsNutritionTest,
    │                CommsSeederTest (+ CommsHelpers)                              (26)
    ├── Billing/     BillingPlanTest, BillingMembershipTest, BillingPaymentTest,
    │                BillingCouponTest, BillingWebhookTest, BillingCommandTest,
    │                BillingPlatformTest, GamificationTest (+ BillingHelpers)     (45)
    └── Cms/         CmsPageTest, CmsBlogContactSeoTest, CmsMarketplaceTest,
                     CmsIntegrationsAiTest, CmsPrivacyDocsTest (+ CmsTestHelpers) (20)
```

The gamification tests live in `Billing/` and the nutrition tests in `Comms/`, following the module ownership described in [modules/](modules/).

---

## 2. Helpers

`tests/TestCase.php` uses `RefreshDatabase`. It calls `seedPlatform()`, which seeds the languages, features, permissions and role templates, and it sends `Accept: application/json` on every request.

`tests/Concerns/CreatesTenantUsers.php`:

| Helper | Returns |
|---|---|
| `makeGym(array $attrs = [])` | A provisioned gym, with role templates cloned |
| `adminOf($gym)` | A user with the gym's owner role |
| `coachOf($gym)` | A user with a coach profile and the Coach role |
| `playerOf($gym, ?User $coachUser = null)` | A user with a player profile, optionally assigned to a coach |
| `userWithRole($gym, 'Receptionist', $attrs)` | A user with any role from the gym |
| `superAdmin()` | A platform operator |
| `actingAsUser($user)` | Authenticates with Sanctum for the following requests |
| `inGym($gym, fn () => …)` | Runs code inside a tenant context, for example to build fixtures with factories |

Module helpers add domain fixtures: `BuildsExerciseLibrary`, `TrainingTestCase`, `ProgressFixtures`, `CommsHelpers`, `BillingHelpers` and `CmsTestHelpers`.

Typical test shape:

```php
public function test_coach_cannot_see_other_gym_player(): void
{
    $gymA = $this->makeGym(); $gymB = $this->makeGym();
    $coach = $this->coachOf($gymA);
    $other = $this->playerOf($gymB);

    $this->actingAsUser($coach)
        ->getJson("/api/v1/coach/players/{$other->player->id}")
        ->assertNotFound();
}
```

---

## 3. Running the tests

The test database is configured in `backend/phpunit.xml`:

| Variable | Value |
|---|---|
| `DB_CONNECTION` | `mysql` |
| `DB_DATABASE` | `fitcoach_test` |
| `CACHE_STORE` | `array` |
| `QUEUE_CONNECTION` | `sync` (queued jobs run inline) |
| `MAIL_MAILER` | `array` |
| `BROADCAST_CONNECTION` | `null` |
| `BCRYPT_ROUNDS` | `4` |

Create the database once:

```bash
mysql -u root -e "CREATE DATABASE fitcoach_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```

### The full suite
```bash
cd backend
php artisan test                      # all suites
php artisan test --testsuite=Feature
php artisan test --stop-on-failure
```

### One module, with a separate database (parallel-safe)
`RefreshDatabase` migrates and truncates its database. Give each module its **own database** so several modules (or several developers or agents) can run at the same time without clobbering each other:

```bash
mysql -u root -e "CREATE DATABASE fitcoach_test_training"
DB_DATABASE=fitcoach_test_training  php artisan test --filter=Training
DB_DATABASE=fitcoach_test_billing   php artisan test --filter=Billing     # includes GamificationTest (namespace match)
DB_DATABASE=fitcoach_test_exercises php artisan test tests/Feature/Exercises
DB_DATABASE=fitcoach_test_progress  php artisan test --filter=Progress
DB_DATABASE=fitcoach_test_comms     php artisan test --filter=Comms
DB_DATABASE=fitcoach_test_cms       php artisan test --filter=Cms
DB_DATABASE=fitcoach_test_admin     php artisan test --filter=Admin
DB_DATABASE=fitcoach_test_core      php artisan test tests/Feature/Core
```

On Windows PowerShell, use `$env:DB_DATABASE='fitcoach_test_training'; php artisan test --filter=Training`.

`--filter` matches the full test name, including the namespace, so `--filter=Billing` runs everything in `Tests\Feature\Billing\`. To run a single test: `php artisan test --filter=test_manual_payment_is_idempotent`.

> Never point tests at the development database `fitcoach`. `RefreshDatabase` would wipe it.

---

## 4. What is covered

Every module follows the same checklist: success, validation (422), unauthenticated (401), forbidden (403), wrong tenant (404), and pagination, filter and sort where applicable.

| Area | Highlights |
|---|---|
| **Auth** | Login returns the permission payload, invalid credentials give 422, suspended-gym users are blocked, 401 is JSON, logout revokes the token, password change needs the current password, registration creates a player in the gym, the public bootstrap endpoint |
| **Tenancy** | Global scope isolation between gyms. Route binding resolves inside your own gym and returns 404 across gyms (`TenantBindingTest`). Cross-tenant cases in every module: players, roles, audit logs, exercises, measurements, conversations, payments, CMS pages. |
| **Permissions** | The platform-only gym endpoints, coach blocked from the admin portal, receptionist and coach permission sets, **privilege escalation prevented** (roles and role assignment), locked roles, platform-only role templates, system health has no secrets |
| **Admin CRUD** | Gyms (create with owner, suspend, activate, restore, logo upload, feature toggles), coaches (invitation, delete keeps players unassigned), players (custom fields, coach capacity, bulk actions validate tenant ids), **CSV import** with row errors, the **CSV export** stream, settings overrides, custom fields, lookups, audit filters, dashboard widgets |
| **Exercise library** | Pivots and translations, shared-library semantics (a gym cannot edit platform rows but can duplicate them), relations (self-reference rejected), archive and restore, publish visibility, filters (muscle, role, equipment, search), body map structure, media (upload, external URL, MIME rejection), cache invalidation, public endpoints strip private fields, idempotent seeder |
| **Workout builder** | Nested save (groups, exercises, sets), set fields validated per **tracking type**, unknown group and other-gym exercise rejected, diff-by-id updates, duplicate and convert create independent copies, the admin template mount |
| **Programs** | Nested save copies workouts into the program, progression rule validation, **assignment is idempotent and notifies**, **template edits don't change assigned snapshots**, cannot assign to another coach's or gym's players, unpublished programs cannot be assigned, pause and resume shift dates, cancel, replace and reschedule, **copy week with load increase** |
| **Workout flow** | Today and scheduled payloads, the **full flow detects PRs and dispatches events**, real notifications, **completing twice is idempotent**, **start and set upsert are retry-safe**, player isolation, **substitution rules**, skip marks the session partial, abandon, **e1RM formulas**, volume skips non-weight exercises, compliance and the missed-marking command, **progression suggestions** generated and applied |
| **Progress** | Measurements (body weight syncs the player, lb input and display conversion, summary and series), private photos with signed URLs and visibility rules, compare and delete, check-in builder and per-type answer validation, submission events and metric sync, the generate command (overdue and reminders), habit upsert idempotency and streaks, readiness, the daily-activity middleware, alert thresholds, **dashboards never fail** |
| **Scheduling** | Appointment overlap and availability, player booking and cancel cutoff, **class capacity, waitlist and promotion**, the calendar merges sources |
| **Messaging** | Who can message whom (player and coach rules, no player-to-player, other gym), idempotent direct chats, unread counts and read receipts, cursor pagination, edit and delete, attachment MIME rules and signed URLs, groups are staff-only, feature disabled gives 403 |
| **Notifications** | Notification centre, preferences honoured, **branded and RTL mail**, welcome on registration, template customize, validate, preview and reset, announcements target their audience, the scheduled announcements command, push subscription register and unregister |
| **Nutrition** | Shared food library rules, categories and units admin, meal plan nested save with macros, duplicate and assign, **server-side macro computation**, today math and coach targets, water target fallback, feature flag |
| **Billing** | Plans CRUD and validation, public plans by slug, a manual payment activates the membership, a pending membership activates only after a staff payment, **lifecycle and invalid transitions**, renew and change plan, player self-cancel and checkout (manual instructions and Stripe redirect), **manual payment idempotency**, payment cannot exceed the balance, partial refunds and limits, **sequential invoice numbers per gym**, invoice transitions, coupons (case-insensitive, date windows, usage limits count only paid, plan restriction), **webhooks** (valid signature activates and a duplicate is a no-op, stale or invalid signatures rejected, payment failed gives past_due, charge refunded), membership commands (past_due, then expired after grace, scheduled cancellation, expiring notification sent once), platform plans and limits |
| **Gamification** | Points idempotent per source with a daily cap, a gym rule overrides the platform rule, levels, a badge is awarded once, player summary and privacy toggle, challenge join and progress, leaderboard opt-out, invite-only challenges and coach scope, feature disabled |
| **CMS** | Pages with sections (HTML stripped, schema per section type), replace, reorder, duplicate and delete, public visibility, preview tokens and tenant isolation, navigation and FAQ, blog scheduling, contact honeypot and throttle, sitemap and robots, coach contact opt-in, marketplace lifecycle (purchase, review, moderation, PaymentCompleted grants access, free listings are instant) |
| **Integrations, AI, privacy, docs** | Credentials are never returned, an AI draft with the null provider fails gracefully and is never applied, an Anthropic draft returns its payload only on accept, the data export job produces a signed file, deletion request, cancel and anonymization, consents, **`fitcoach:openapi` generates valid JSON** |
| **Seeders** | Catalogue seeders are idempotent (communication, exercise library) |

---

## 5. Lazy-loading protection

`AppServiceProvider` calls `Model::preventLazyLoading(! app()->isProduction())`:
- **In tests**, any lazy-loaded relation throws `LazyLoadingViolationException`, so N+1 queries fail the build. Always eager-load (`with()`, `load()`, `loadCount()`) in services and resources.
- In local and staging environments, violations are logged as warnings (`N+1 lazy load`) instead of throwing.
- In production, the check is off.

Two other behaviours worth knowing:
- `QUEUE_CONNECTION=sync` in tests, so queued listeners and jobs (gamification refresh, mail, announcements, webhooks) run inline and their effects can be asserted directly.
- Events are dispatched after commit. Tests that assert notifications rely on the transaction committing inside the request.

---

## 6. Frontend verification

The SPA has no unit test suite. Verification happens in three layers:

1. **Production build.** `npm run build` must succeed with no errors. Vite compiles every lazily-loaded page, so broken imports and syntax errors are caught.
2. **Lint.** `npm run lint` runs **oxlint** over `src/`. It must be clean, with no `console.log` calls left behind and no unused imports.
3. **Visual and E2E checks with Playwright screenshots.** Pages are opened in a headless browser against the seeded demo data, logging in as the demo accounts, at desktop and mobile viewports and in light, dark, EN and RTL Arabic. Each page is checked for its loading, empty and error states and for layout regressions. The screenshots in [`docs/screenshots/`](screenshots/) were produced this way. Playwright is not a dependency of `frontend/package.json`. It is run ad hoc, for example with `npx playwright` from a scratch directory, against `http://127.0.0.1:5173`.

A manual smoke test before a release:
- [ ] Log in as each demo role (super admin, owner, coach, player) and open every nav item. There should be no 403 for allowed items and no console errors.
- [ ] As the player, start a workout, log sets, swap an exercise, finish it, and see the PR celebration.
- [ ] As the coach, build a workout with a superset, build a program, assign it, and see it on the player's Today screen.
- [ ] Switch to Arabic. Layout is RTL, numbers and dates are localized, charts are mirrored.
- [ ] Log in as `owner@pulse.test`. No Iron House data is visible anywhere.
- [ ] As the admin, assign a membership with a manual payment, and check the invoice number and the payment in the reports.

---

## 7. Writing new tests

- Put them in `tests/Feature/<Module>/`, name them `test_<behaviour>`, and use the helpers above.
- Always include a 401, a 403 (missing permission), a **404 for another gym's record**, a 422 for bad input, and the happy path.
- For idempotent endpoints, call them twice and assert that no duplicate rows were created.
- For time-based logic, use `$this->travelTo(...)` and remember the player's and gym's timezones.
- Run your module against its own database (`DB_DATABASE=fitcoach_test_<module>`) while developing. Run the full suite before you merge.
