# FitCoach — Engineering Conventions (READ BEFORE WRITING CODE)

Monorepo: `backend/` (Laravel 12, PHP 8.2, MariaDB 10.4 / MySQL 8) and `frontend/` (React 18 + Vite + MUI 6 SPA).
Local: DB `fitcoach` (root, no password) on 127.0.0.1:3306. API served at `http://127.0.0.1:8000/api/v1`. SPA at `http://localhost:5173`.

## Golden rules
- NO hardcoded business data (exercises, muscles, plans, prices, roles, templates, content, branding). It lives in DB tables, seeded by seeders, editable through admin CRUD.
- Technical constants (permission *keys* checked in code, status machine values, question *types*, enum-like technical values) may live in code (PHP enums / config).
- Backend is authoritative: every endpoint enforces auth → tenant → permission → ownership.
- Never return unbounded lists: paginate (default 20, max 100).

## Backend

### Layout
- `app/Http/Controllers/Api/V1/<Area>/XController.php` areas: `Auth`, `Admin`, `Coach`, `Player`, `Public`, `Shared` (cross-portal resources e.g. exercises, notifications, messages).
- Controllers extend `App\Http\Controllers\Api\ApiController` (has `success()`, `created()`, `paginated()`, `error()`, `noContent()`).
- Validation in `app/Http/Requests/<Area>/...Request.php` (FormRequest). Never `$request->all()` into models.
- Output with `app/Http/Resources/...Resource.php` (JsonResource).
- Business logic in `app/Services/<Domain>/...Service.php`. Controllers stay thin.
- Events `app/Events`, listeners `app/Listeners`, jobs `app/Jobs`, policies `app/Policies`, enums `app/Enums`.

### Response format (ApiController)
```
success: {"success":true,"message":"...","data":{...}}
paginated: {"success":true,"message":null,"data":[...],"meta":{"current_page","last_page","per_page","total","from","to"}}
error: {"success":false,"message":"...","errors":{field:[msg]}}   (422 validation, 401, 403, 404, 429, 500)
```
Exception rendering for /api/* is centralized in `bootstrap/app.php` — always JSON, never stack traces in production.

### Listing (search / filter / sort / paginate)
Use `App\Support\Listing\ListQuery`:
```php
$q = ListQuery::for(Player::query()->with('user'), $request)
    ->search(['first_name','last_name','user.email'])      // ?search=
    ->filters(['status' => 'exact', 'coach_id' => 'exact', 'created_at' => 'date_range']) // ?filter[status]=active
    ->sorts(['created_at','first_name'], default: '-created_at') // ?sort=-created_at (whitelisted only)
    ->withTrashed($request->boolean('trashed'));
return $this->paginated($q->paginate(), PlayerResource::class);
```

### Multi-tenancy (single database, `gym_id` column)
- `App\Support\Tenancy\TenantContext` (singleton) holds the current gym id. Set by `tenant` middleware from the authenticated user's `gym_id`. Platform super admins may act inside a gym via header `X-Gym-Id`.
- Tenant-owned models `use App\Models\Concerns\BelongsToGym;` → global scope `where gym_id = current`, auto-fills `gym_id` on create, `gym()` relation. Column: `$table->foreignId('gym_id')->constrained()->cascadeOnDelete(); $table->index(...)`.
- Shared library models (exercises, muscles, equipment, categories, goals, levels, foods, measurement types…) `use App\Models\Concerns\SharedLibrary;` → `gym_id` NULLABLE; NULL = platform-wide content visible to all gyms; scope = `gym_id IS NULL OR gym_id = current`. Gym admins edit only their own rows; platform rows editable by super admin only (`$model->isEditableBy($user)`).
- When no tenant is set and user is super admin, scopes are not applied (platform view). Use `Model::withoutGymScope()` only in system jobs.
- Validation of foreign ids must be tenant-aware: use `App\Rules\BelongsToTenant::for(Player::class)` or `Rule::exists(...)->where(gym_id...)`.

### Auth & permissions
- Sanctum bearer tokens (`Authorization: Bearer`). Login: `POST /api/v1/auth/login`.
- spatie/laravel-permission with **teams** (team key = `gym_id`). Roles are DB records (per gym, or global templates with gym_id NULL). Permissions keys are registered in `config/fitcoach_permissions.php` and synced by `PermissionSeeder`.
- Portal access via permissions `portal.admin`, `portal.coach`, `portal.player` (never role-name checks).
- `users.is_super_admin` = platform operator; `Gate::before` grants everything.
- Policies: `$user->can('players.view')` AND relationship check (coach sees only assigned players unless `players.view_all`; player sees only own data).
- Route middleware: `auth:sanctum`, `tenant`, `feature:<key>` (module enabled for gym), `permission:<key>` (spatie).

### Settings & feature flags
- `App\Services\Settings\SettingsService` → `settings()->get('workout.default_rest_seconds', default)` — typed rows (`settings` table: key, group, type, value, gym_id nullable; gym overrides platform). Definitions in `config/fitcoach_settings.php` (key, type, group, default, validation rules).
- `App\Services\Features\FeatureService` → `features()->enabled('nutrition')` — `features` table + `gym_features` override.

### Audit
- Models `use App\Models\Concerns\Auditable;` → creates `audit_logs` rows on created/updated/deleted/restored, excluding `$hidden` and `$auditExclude`.
- Manual: `audit('program.assigned', $model, ['player_id'=>..])`.

### Translations of DB content
- `spatie/laravel-translatable`: translatable columns are JSON, e.g. `name` => `{"en":"Bench Press","ar":"ضغط البنش"}`. Model: `use HasTranslations; public array $translatable = ['name','description'];`
- Request locale from `Accept-Language` header (middleware `locale`). Resources output the localized string; admin show endpoints also include `translations: {name:{en,ar}}`.
- Requests accept either a string (stored in current locale) or an object `{en:..., ar:...}`.

### Media
- `App\Services\Media\MediaService::store(UploadedFile $file, string $collection, ?Model $owner, bool $private=false)` → `Media` model (tenant-aware). Validated MIME whitelist. Private files served via signed temporary routes only.

### Notifications
- `App\Services\Notifications\NotificationService::notify($user, 'event.key', ['player_name'=>...])` renders DB `notification_templates` (per gym/locale/channel) with `{{var}}` placeholders → creates in-app notification (Laravel `notifications` table) and queues mail where enabled. Never hardcode notification text in controllers.

### Migrations
- Timestamp prefixes per module to keep order deterministic: core `2026_01_01_0000xx`, gym/people `2026_01_02_*`, exercise library `2026_01_03_*`, workouts `2026_01_04_*`, programs `2026_01_05_*`, progress `2026_01_06_*`, coach tools `2026_01_07_*`, messaging/notifications `2026_01_08_*`, nutrition `2026_01_09_*`, billing `2026_01_10_*`, gamification `2026_01_11_*`, CMS `2026_01_12_*`, integrations `2026_01_13_*`.
- Always FKs, indexes on gym_id / user_id / status / created_at / lookup fields, unique constraints, softDeletes where recovery makes sense.
- MariaDB 10.4 compatible (json columns ok; avoid functional indexes).

### Tests
- Pest/PHPUnit feature tests in `tests/Feature/<Module>/`. Use factories + `tests/Concerns/CreatesTenantUsers.php` helpers (`$this->adminOf($gym)`, `$this->coachOf($gym)`, `$this->playerOf($gym, $coach)`). Test DB: `fitcoach_test` (MySQL) — see phpunit.xml.
- Cover: success, validation (422), unauthenticated (401), forbidden (403), wrong tenant (404), pagination/filter/sort.

## Frontend
- `frontend/src/`:
  - `api/client.js` (axios instance: baseURL from `VITE_API_URL`, bearer token, `Accept-Language`, `X-Gym-Id`; normalizes errors), `api/<domain>.js` per domain.
  - `app/` providers (Auth, Theme/Branding, I18n/RTL, Toast, Confirm, QueryClient).
  - `components/` design system: `DataTable`, `PageHeader`, `StatCard`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmDialog`, `FormFields` (RHF-bound: `TextField`, `SelectField`, `AsyncSelectField`, `TranslatableField`, `ImageUpload`, `Repeater`…), `charts/`, `BodyMap/`.
  - `layouts/` `AdminLayout`, `CoachLayout`, `PlayerLayout`, `PublicLayout`, `AuthLayout`.
  - `features/<domain>/` pages & domain components. `routes/` route tables (lazy loaded).
  - `i18n/locales/en.json`, `ar.json` — UI chrome strings only (labels/buttons). Business content always comes from API.
- Data fetching: `@tanstack/react-query` with hooks `useList(key, fn, params)`; forms: `react-hook-form`.
- Authorization in UI via `useCan('players.create')` from user.permissions; feature visibility via `useFeature('nutrition')`. NEVER `if (role === 'coach')`.
- Branding from API (`gym.branding`) drives MUI theme (primary/secondary colors, app name, logo). Dark/light/system modes. RTL for Arabic (`stylis-plugin-rtl`, `dir` on html).
- Every page: loading skeleton, error state with retry, empty state with CTA, responsive (xs→xl).

## Module integration rules (parallel development — FOLLOW EXACTLY)
Several engineers work in parallel. Avoid touching files you don't own.
- **Routes**: create your own `backend/routes/api/v1/<module>.php` (auto-loaded by routes/api.php inside the `v1` prefix). Never edit another module's route file. Use `Route::middleware(['auth:sanctum','tenant'])` and `permission:` / `feature:` middleware.
- **Morph aliases**: add `backend/config/morph/<module>.php` returning `['alias' => Model::class]`. All files merged automatically.
- **Seeders**: `backend/database/seeders/Modules/MxxNameSeeder.php` (namespace `Database\Seeders\Modules`), run automatically in filename order after core demo data (M02 people/admin, M03 exercises, M04 workouts, M05 programs, M06 progress, M07 coach tools, M08 messaging/notifications, M09 nutrition, M10 billing, M11 gamification, M12 CMS, M13 integrations). Idempotent (`updateOrCreate`). Demo data only when `! app()->isProduction()`; catalogue data (templates, defaults) always.
- **Shared config files** (`config/fitcoach_permissions.php`, `config/fitcoach_settings.php`): you MAY add new keys with a minimal targeted Edit (re-read the file right before editing; never rewrite the file). After adding permissions, also grant them to the relevant role templates in `database/seeders/RoleTemplateSeeder.php` with a minimal Edit (only for your keys).
- **Demo accounts** (password `password`): super admin `admin@fitcoach.test`; Iron House Fitness (slug `iron-house`, id 1): owner `owner@ironhouse.test`, coaches `coach@ironhouse.test` (Alex Morgan, coach id 1) and `layla@ironhouse.test`, players `player@ironhouse.test` (Jordan Reyes, player id 1, coach Alex), maya@, ethan@, noor@ (Alex), liam@, hana@, karim@ (Layla), sofia@ (no coach). Second gym Pulse Athletics (`pulse-athletics`): `owner@pulse.test`, `coach@pulse.test`, `player@pulse.test` — use it for tenant-isolation tests.
- **Domain events** (already defined in `app/Events`, constructor arg in parentheses): `WorkoutCompleted(WorkoutLog)`, `PersonalRecordCreated(PersonalRecord)`, `ProgramAssigned(ProgramAssignment)`, `CheckInSubmitted(CheckIn)`, `MembershipActivated(Membership)`, `PaymentCompleted(Payment)`, `HabitLogged(HabitLog)`. Owning modules dispatch them (`DB::afterCommit` / `event()` after transaction). Listeners go in `app/Listeners/<Module>/` (Laravel auto-discovers listeners by type-hint).
- **Notifications**: `app(\App\Services\Notifications\NotificationService::class)->notify($users, 'event.key', [vars])`. Add default platform templates for your events (in_app + mail, en + ar) in your module seeder into `notification_templates` (gym_id NULL). Event keys: `workout.assigned`, `workout.completed`, `pr.created`, `program.assigned`, `checkin.due`, `checkin.submitted`, `message.received`, `membership.activated`, `membership.expiring`, `payment.completed`, `payment.failed`, `challenge.joined`, `badge.earned`, `announcement`.
- **Exercise library schema** is already created (migration `2026_01_03_000001`, models `Exercise`, `MuscleGroup`, `BodyRegion`, `Equipment`, `ExerciseCategory`, `MovementPattern`, `ExerciseMedia`, `ExerciseRelation`). `Exercise::tracking_type` ∈ weight_reps|reps|time|distance|distance_time|weight_time drives prescription/logging fields; `$exercise->tracksWeight()` decides whether volume applies.
- **Tests**: `tests/TestCase.php` already uses RefreshDatabase + seeds platform data + helpers in `tests/Concerns/CreatesTenantUsers.php` (`makeGym()`, `adminOf($gym)`, `coachOf($gym)`, `playerOf($gym, $coachUser)`, `superAdmin()`, `actingAsUser($user)`, `inGym($gym, fn)`). Run only your tests while developing: `php artisan test --filter=YourModule` (full suite is shared; MySQL test DB `fitcoach_test`). Lazy loading throws in tests — eager load.
- **PHP version is 8.2** (no 8.3/8.4-only syntax). DB is MariaDB 10.4.
- Don't run `migrate:fresh` on the dev DB `fitcoach` while others work — use `php artisan migrate` (additive) and `php artisan db:seed --class=Database\Seeders\Modules\YourSeeder`.
- Don't start/stop servers on ports 8000/5173 (they're shared and already running). Don't commit to git.
- Write a short `docs/modules/<module>.md`: tables, endpoints (method, path, permission), events, settings, decisions.
