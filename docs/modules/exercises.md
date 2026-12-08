# Module M03: Exercise library, anatomy & body map (backend)

## Tables
Every table here is a shared library table: `gym_id` NULL marks a platform row. Each gym sees platform rows plus
its own rows.
- `muscle_groups`: hierarchical (`parent_id`), with region, body_side, color, model_identifier,
  anatomy_image_path, recovery_hours. Soft deletes.
- `body_regions`: clickable map shapes with view, **side** (added by migration `2026_01_03_000002`), svg_id and
  model_identifier. Linked to muscles through `body_region_muscle`. See [body-map-svg.md](body-map-svg.md).
- `equipment` (image, weight_applicable), `exercise_categories` (icon, color), `movement_patterns`. All soft-delete.
- `exercises`: translatable texts, difficulty, tracking_type, mechanic, laterality, force, allow_substitution,
  status (draft/published/archived), video_url, thumbnail, usage_count. Soft deletes.
- Pivot and child tables:
  - `exercise_muscle` (role primary|secondary|stabilizer, activation 0–100)
  - `equipment_exercise` (is_optional)
  - `exercise_exercise_category`
  - `exercise_media` (upload or external URL, caption, language, duration, primary flag, status, order)
  - `exercise_relations` (alternative|progression|regression, reason, translatable notes, order)
- Migration `2026_01_03_000002` is additive only: `body_regions.side`, plus indexes on
  `exercises(usage_count)`, `exercises(status, gym_id)` and `exercise_media(exercise_id, status)`.

## Endpoints (`/api/v1`)

### Read (auth:sanctum + tenant, any portal)
Non-managers see published exercises only. A manager is anyone holding `exercises.update`, or a super admin.

| Method | Path | Notes |
|---|---|---|
| GET | `/exercises` | Paginated. Filters are accepted as `filter[x]` or `x`: `search` (name in any locale, case-insensitive, or slug), `muscle_id` / `muscle` (slug; includes child muscles), `muscle_role`, `equipment_id`, `equipment_ids`, `available_equipment` (required equipment ⊆ list), `category_id`, `movement_pattern_id`, `difficulty`, `tracking_type`, `mechanic`, `laterality`, `force`, `is_global`, `status` (managers only; archived rows are hidden unless asked for). Sorts: `name`, `created_at`, `usage_count`, `difficulty` (prefix `-` for descending). |
| GET | `/exercises/{id\|slug}` | Detail. A gym row overrides a platform row that has the same slug. |
| GET | `/exercise-filters` | All facets in one call (cached). |
| GET | `/muscles?tree=1&region=` | Cached. |
| GET | `/muscles/{id\|slug}` | Muscle with parent, children, body_regions, exercise_count and the 12 top exercises. |
| GET | `/muscles/{id\|slug}/exercises?role=` | Paginated. Each item has `target`. |
| GET | `/body-regions?view=` | Cached. |
| GET | `/body-map?view=front\|back` | Cached. |
| GET | `/body-map/regions/{id\|slug}/exercises?role=` | Paginated. Each item has `target`. |
| GET | `/equipment`, `/exercise-categories`, `/movement-patterns` | Cached. Full active list, hard cap 500. |

### Public (no auth; tenant = `?gym={slug}` or `X-Gym-Slug`, set by middleware `ResolvePublicGym`)
Without a gym, only platform content is returned. An unknown or suspended gym returns 404. Published exercises
only. These fields are stripped: status, usage_count, gym_id, can_edit, personal.
`GET /public/exercises`, `/public/exercises/{id|slug}`, `/public/exercise-filters`, `/public/body-map`,
`/public/body-map/regions/{id|slug}/exercises`, `/public/muscles`, `/public/muscles/{id|slug}`,
`/public/muscles/{id|slug}/exercises`, `/public/equipment`, `/public/exercise-categories`.

### Admin (auth:sanctum + tenant + `permission:portal.admin` + the permission below)
Updates accept PUT, PATCH or POST (POST is for multipart uploads).

| Resource | Routes | Permission |
|---|---|---|
| `muscle-groups` | index, store, show, update, destroy, `{id}/restore`, `reorder` (`{ids:[]}`); `image` upload / `remove_image`; `body_region_ids` | muscles.manage |
| `body-regions` | index, store, show, update, destroy (hard delete), `reorder`, `PUT {id}/muscles` (`{muscle_ids}`) | muscles.manage |
| `equipment` | CRUD + restore + reorder; `image` / `remove_image` | equipment.manage |
| `exercise-categories`, `movement-patterns` | CRUD + restore + reorder | categories.manage |
| `exercises` | GET list/show | exercises.view |
| | POST store, `{id}/duplicate` | exercises.create |
| | update, `{id}/archive`, `{id}/unarchive`, `PUT {id}/relations` | exercises.update |
| | DELETE (soft), `{id}/restore` | exercises.delete |
| `exercises/{id}/media` | GET | exercises.view |
| | POST (`file` image/gif/video **or** `external_url`), `{media}` update/delete, `reorder` | exercises.update |

Admin lists support `search`, `filter[is_active|region|view|parent_id|is_global]`, `trashed=1` and
`sort=sort_order|name|created_at`. A super admin in platform mode (no `X-Gym-Id`) sees platform rows by default.
`filter[gym_id]=N` or `filter[gym_id]=all` widens that.

### Exercise write payload
Every translatable text accepts either a string, stored in the request locale, or an object like
`{"en": "...", "ar": "..."}`. An empty locale value removes that locale.

```json
{ "name": {"en": "...", "ar": "..."}, "slug": "optional", "description": "...", "instructions": "...",
  "setup_instructions": "...", "execution_instructions": "...", "breathing_instructions": "...",
  "common_mistakes": "...", "safety_notes": "...", "seo_title": "...", "seo_description": "...",
  "difficulty": "beginner|intermediate|advanced",
  "tracking_type": "weight_reps|reps|time|distance|distance_time|weight_time",
  "mechanic": "compound|isolation", "laterality": "bilateral|unilateral", "force": "push|pull|static",
  "allow_substitution": true, "status": "draft|published|archived", "movement_pattern_id": 1,
  "video_url": "https://youtu.be/…", "thumbnail": "<file>", "remove_thumbnail": false,
  "muscles": [{"id": 3, "role": "primary", "activation": 85}],
  "equipment": [1, {"id": 2, "is_optional": true}], "category_ids": [1],
  "relations": [{"related_exercise_id": 9, "type": "alternative", "reason": "equipment_unavailable", "notes": {"en": "…"}, "sort_order": 0}] }
```

Omitted pivots are left unchanged. A pivot sent as `[]` clears it.

## Response shapes
- **List item:**
  - Core fields: `id, slug, name, description, difficulty, tracking_type, tracks_weight, mechanic, laterality, force, allow_substitution`.
  - Media fields: `thumbnail_url, video_url, video_provider`.
  - Internal fields, omitted on public routes: `status, usage_count, created_at`.
  - Relations:
    - `movement_pattern {id, slug, name}`
    - `primary_muscles[]` and `secondary_muscles[]`, each `{id, name, slug, color, model_identifier, parent_id, role, activation}`
    - `equipment[] {id, slug, name, is_optional}`
    - `categories[] {id, slug, name, color}`
  - Flags: `is_global`, plus `can_edit` on admin lists. Body-map and muscle lists also include `target {muscle_id, role, activation}`.
- **Detail:** the list item plus:
  - Instructions: `instructions, setup_instructions, execution_instructions, breathing_instructions, common_mistakes, safety_notes, seo_title, seo_description`.
  - `stabilizer_muscles` and `video_embed_url`.
  - `media[] {id, type, provider, url, embed_url, thumbnail_url, mime_type, caption, language, duration_seconds, is_primary, sort_order}`.
  - `alternatives[]`, `progressions[]` and `regressions[]`, each `{id, slug, name, difficulty, tracking_type, thumbnail_url, reason, notes, sort_order}`.
  - Workout fields: `prescription_fields, log_fields, primary_metric, can_substitute` (= allow_substitution).
  - `personal`: only present when `App\Services\Training\ExerciseHistoryService` exists. It is filled from `->summaryFor($exercise, $user)`.
  - The admin show adds `translations` (every translatable field as `{en, ar}`), `relations[]` (edit form), `muscles[] {id, role, activation}` and `gym_id`.
- **Prescription schema:** `App\Services\Exercises\ExercisePrescriptionSchema` provides `prescriptionFields(type)`,
  `logFields(type)`, `forExercise($e)` and `all()`.

  | tracking_type | prescription_fields |
  |---|---|
  | weight_reps | sets, reps, weight, rpe, rir, rest_seconds, tempo |
  | reps | sets, reps, rpe, rir, rest_seconds, tempo |
  | time | sets, duration_seconds, rpe, rest_seconds |
  | distance | sets, distance_meters, rpe, rest_seconds |
  | distance_time | sets, distance_meters, duration_seconds, pace, rpe, rest_seconds |
  | weight_time | sets, weight, duration_seconds, rpe, rest_seconds |

## Ownership rules
- **Gym admin.** New rows always go into the admin's gym. Editing or deleting a platform row returns **403**.
  A row from another gym is invisible and returns **404**. Duplicating a platform row creates an editable copy in
  the gym. The copy keeps its muscles, equipment, categories, relations and media references.
- **Super admin.** In platform mode (no `X-Gym-Id`), creates and edits platform rows. With `X-Gym-Id`, acts inside
  that gym.
- **Referenced ids** (muscles, equipment, categories, relations, parent, region muscles) must be platform rows or
  rows of the owning gym. This is enforced with `BelongsToTenant` plus `LibrarySupport::visibleTo()`.
- **Integrity checks.** An exercise cannot relate to itself. Duplicate relations are rejected. A muscle hierarchy
  cannot contain a cycle.
- **Slugs** are unique per gym. Platform uniqueness is enforced in code, because a unique index allows several
  NULL gym_id rows.

## Caching
- `App\Services\Exercises\ExerciseLibraryCache` caches muscles, equipment, categories, patterns, the body map and
  filter facets.
- Keys are versioned per gym and per locale: `exlib:{name}:{gym|p}:{locale}:{platformVer}:{gymVer}:{hash}`, with a
  6-hour TTL.
- `App\Observers\ExerciseLibraryObserver`, attached with `#[ObservedBy]` on all library models, bumps the version
  on save, delete or restore. A platform write invalidates every gym. A gym write invalidates only that gym.
- Pivot syncs bump the version explicitly from the services. The cache does not need tagged-cache support.

## Seeder
- `Database\Seeders\Modules\M03ExerciseLibrarySeeder` seeds catalogue data, so it also runs in production.
  Platform rows only. The data lives in `database/seeders/Modules/Data/ExerciseLibrary/`: `taxonomy.php` and
  `exercises_a|b|c.php`.
- Contents:
  - 36 muscles (hierarchical, en + ar, colours, recovery hours)
  - 50 body regions (front and back, left and right shapes)
  - 23 equipment items, 9 categories, 12 movement patterns
  - **74 exercises** with full en/ar coaching content and 154 relations. Tracking types: 48 weight_reps, 17 reps,
    5 time, 2 distance, 1 distance_time, 1 weight_time. `video_url` is null.
- The seeder only inserts: it matches existing rows by slug, including soft-deleted rows, and never overwrites
  admin edits. It skips immediately once every row is present.

## Events and settings
None. Other modules may increment `exercises.usage_count`.

## Tests
`tests/Feature/Exercises/` contains 7 classes and 24 tests. Run them with:

```
DB_DATABASE=fitcoach_test_exercises php artisan test tests/Feature/Exercises
```

## Decisions
- Library models are resolved by hand in controllers rather than through implicit route binding. This guarantees
  the tenant scope applies after the `tenant` middleware, and lets routes accept either an id or a slug.
- Lookup read endpoints return the whole active list (capped at 500) instead of paginating. They are small,
  bounded catalogues that the UI needs complete for pickers and facets.
- Managers also see inactive media and draft or archived exercises on the shared read endpoints. Players and
  coaches without `exercises.update` see published content and active media only.
- Coaches currently have no write endpoints in this module. All writes require `portal.admin`.
