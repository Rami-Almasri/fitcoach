# FitCoach database

FitCoach uses **one MySQL 8 / MariaDB 10.4+ database** for every tenant. Everything here comes from `backend/database/migrations/*`. Tenancy rules are covered in [TENANCY.md](TENANCY.md) and per-module behaviour in [modules/](modules/).

- [Conventions](#conventions)
- [ER overview](#er-overview)
- [Tables by module](#tables-by-module)
- [Translatable columns](#translatable-json-columns)
- [Indexes, constraints and soft deletes](#indexes-constraints-and-soft-deletes)

---

## Conventions

| Topic | Rule |
|---|---|
| Primary keys | `id` bigint auto-increment. The exceptions are `notifications.id` (uuid), `invoice_sequences.gym_id`, and the Laravel framework tables. |
| Tenancy column | `gym_id` FK to `gyms.id`. See the **Tenancy** column in the tables below. |
| Timestamps | `created_at` / `updated_at` on almost every table. Append-only ledgers (`audit_logs`, `points_transactions`, `membership_events`) have `created_at` only. |
| Money | `decimal(10,2)` plus a `currency` char(3) |
| Weights and lengths | Stored in **canonical units**: kg, cm, metres, seconds, ml. Display units come from the `units.*` settings. |
| Translatable text | JSON columns `{"en": "...", "ar": "..."}` (spatie/laravel-translatable) |
| Status values | Short strings (`string(16)`). The allowed values are technical constants enforced in code. |
| Morphs | An enforced morph map. Core aliases are in `AppServiceProvider`, plus `config/morph/<module>.php` (for example `player`, `workout_log`, `program_purchase`). |
| Migration order | One timestamp prefix per module: `2026_01_01` core … `2026_01_13` integrations and privacy |

**Tenancy legend**

| Tag | Meaning | Model trait |
|---|---|---|
| **T** | Tenant-owned: `gym_id NOT NULL`, scoped to the current gym | `BelongsToGym` |
| **S** | Shared library: `gym_id NULL` = platform row visible to every gym, otherwise visible to that gym only | `SharedLibrary` |
| **C** | Child row: no `gym_id`, tenancy inherited through the parent FK | — |
| **U** | User-scoped (`user_id`), or `gym_id` nullable and informational | — |
| **P** | Platform-level, not tenant data | — |

---

## ER overview

The core entities and their relationships. Library pivots and many child tables are left out for readability.

```mermaid
erDiagram
    GYMS ||--o{ USERS : "employs / has members"
    GYMS ||--o{ COACHES : has
    GYMS ||--o{ PLAYERS : has
    USERS ||--o| COACHES : "is (profile)"
    USERS ||--o| PLAYERS : "is (profile)"
    COACHES ||--o{ PLAYERS : "coaches (coach_id)"
    GYMS ||--o{ ROLES : "per-gym roles (team)"
    ROLES }o--o{ PERMISSIONS : grants
    USERS }o--o{ ROLES : "model_has_roles (gym_id)"

    EXERCISES }o--o{ MUSCLE_GROUPS : exercise_muscle
    BODY_REGIONS }o--o{ MUSCLE_GROUPS : body_region_muscle
    EXERCISES }o--o{ EQUIPMENT : equipment_exercise

    WORKOUTS ||--o{ WORKOUT_EXERCISE_GROUPS : groups
    WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
    WORKOUT_EXERCISES ||--o{ WORKOUT_SETS : prescribes
    WORKOUT_EXERCISES }o--|| EXERCISES : uses

    PROGRAMS ||--o{ PROGRAM_WEEKS : "phases → weeks"
    PROGRAM_WEEKS ||--o{ PROGRAM_DAYS : days
    PROGRAM_DAYS ||--o{ PROGRAM_DAY_WORKOUTS : schedules
    PROGRAM_DAY_WORKOUTS }o--|| WORKOUTS : "program-owned copy"
    PROGRAMS ||--o{ PROGRAM_ASSIGNMENTS : assigned
    PLAYERS ||--o{ PROGRAM_ASSIGNMENTS : receives
    PROGRAM_ASSIGNMENTS ||--o{ SCHEDULED_WORKOUTS : generates
    SCHEDULED_WORKOUTS }o--|| WORKOUTS : "per-player snapshot"

    PLAYERS ||--o{ WORKOUT_LOGS : logs
    SCHEDULED_WORKOUTS |o--o| WORKOUT_LOGS : "completed by"
    WORKOUT_LOGS ||--o{ WORKOUT_EXERCISE_LOGS : contains
    WORKOUT_EXERCISE_LOGS ||--o{ WORKOUT_SET_LOGS : sets
    WORKOUT_LOGS ||--o{ PERSONAL_RECORDS : detects

    PLAYERS ||--o{ PLAYER_MEASUREMENTS : measured
    PLAYERS ||--o{ CHECK_INS : submits
    PLAYERS ||--o{ HABIT_LOGS : logs
    PLAYERS ||--o{ NUTRITION_LOGS : logs

    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : "subscribed to"
    PLAYERS ||--o{ MEMBERSHIPS : holds
    MEMBERSHIPS ||--o{ INVOICES : billed
    INVOICES ||--o{ INVOICE_ITEMS : lines
    INVOICES ||--o{ PAYMENTS : "paid by"
    PAYMENTS ||--o{ REFUNDS : refunded

    PLAYERS ||--o{ POINTS_TRANSACTIONS : earns
    PLAYERS ||--o{ PLAYER_BADGES : earns
    CHALLENGES ||--o{ CHALLENGE_PARTICIPANTS : has
```

---

## Tables by module

### Core and platform (`0001_01_01_*`, `2026_01_01_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `gyms` | — (it *is* the tenant) | name, **slug** (unique), description (T), logo/favicon/cover paths, contact and address, `timezone`, `currency`, `locale`, social_links, business_hours, **branding** JSON, `status` (active/suspended/…), trial_ends_at, suspended_at, suspension_reason, onboarding JSON | Soft deletes. Audited. |
| `users` | U (`gym_id` nullable, FK null on delete) | first/last/name, **email** (unique), phone, avatar_path, locale, timezone, theme_preference, **is_super_admin**, status, 2FA columns, last_login_at/ip, `deletion_requested_at` | Soft deletes. A super admin has no gym. Login accounts for staff and players alike. |
| `password_reset_tokens`, `sessions` | — | Laravel framework | |
| `personal_access_tokens` | — | Sanctum tokens: `tokenable` morph, hashed token (unique), abilities, last_used_at, `expires_at` | |
| `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs` | — | Laravel cache and queue (database drivers) | `failed_jobs` is surfaced in System Health |
| `permissions` | P | name, guard_name, **group**, description | Synced from `config/fitcoach_permissions.php` by `PermissionSeeder` |
| `roles` | S (team column `gym_id`) | name, guard_name, description, **is_locked**, sort_order | Unique (gym_id, name, guard_name). `gym_id NULL` = role **template**. |
| `model_has_roles`, `model_has_permissions`, `role_has_permissions` | team = `gym_id` | spatie pivots, with the team key on assignments | |
| `settings` | S | `group`, `key`, `type`, `value` (text) | Unique (gym_id, key). The platform row (NULL) is overridden by the gym row. |
| `features` | P | **key** (unique), name (T), description (T), group, `default_enabled`, is_active, sort_order | 17 modules |
| `gym_features` | T | gym_id, feature_id, `enabled` | Unique (gym_id, feature_id) |
| `audit_logs` | U (`gym_id` nullable) | user_id, `action` (indexed), auditable morph, old_values, new_values, meta (JSON), ip, user_agent, created_at | Index (auditable_type, auditable_id). Append-only. |
| `media` | U (`gym_id` nullable) | **uuid**, uploaded_by, `model` morph, collection, disk, path, thumbnail_path, original_name, mime_type, kind (image/video/document), size, width, height, duration, **is_private**, meta | Soft deletes. Private files are served only through signed URLs. |
| `languages` | P | code (unique), name, native_name, direction (ltr/rtl), is_active | en, ar |
| `experience_levels`, `training_goals` | S | slug, name (T), description (T), icon, color, metadata, rank, is_active, sort_order | Unique (gym_id, slug). Soft deletes. |
| `custom_fields` | S | `entity_type` (player/coach), key, label (T), `type`, options, help_text (T), is_required, is_active, visible_to_player | Unique (gym_id, entity_type, key) |
| `custom_field_values` | C | custom_field_id, `entity` morph, value | Unique (field, entity) |

### People (`2026_01_02_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `coaches` | T | user_id (unique), slug (unique per gym), bio (T), specialization (T), **headline** (T, added by M12), certifications JSON, years_experience, hire_date, status, `is_public`, **show_contact** (M12), accepts_new_clients, **max_clients**, social_links, **availability** JSON `{mon:[["07:00","12:00"]]}` | 1:1 users. Soft deletes. |
| `players` | T | user_id (unique), **coach_id** (null on delete), experience_level_id, primary_goal_id → training_goals, date_of_birth, gender, height_cm, weight_kg (latest body weight), status, start_date, notes, emergency contact, tags JSON, **preferences** JSON (e.g. `leaderboard_opt_in`), profile_visibility, onboarded_at, consented_at, `last_activity_at` | Index (gym_id, coach_id). Soft deletes. |
| `player_goals` | C (via player) | training_goal_id, title, is_primary, target_weight_kg, target_body_fat, target_exercise_id → exercises, target_value and unit, target_date, status, achieved_at | |
| `coach_notes` | T | player_id, author_id, nullable `notable` morph (workout log, check-in…), body, is_pinned | Private to staff. Soft deletes. Index (gym_id, player_id, is_pinned). |

### Exercise library and anatomy (`2026_01_03_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `muscle_groups` | S | **parent_id** (hierarchy), slug, name (T), description (T), region, body_side, anatomy_image_path, **model_identifier**, color, **recovery_hours**, is_active, sort_order | Unique (gym_id, slug). Soft deletes. |
| `body_regions` | S | slug (= svg_id), name (T), `view` (front/back), **side** (left/right/center), **svg_id**, model_identifier, is_active | Unique (gym_id, slug). Index (view, svg_id). Hard delete. |
| `body_region_muscle` | C | body_region_id, muscle_group_id | Unique pair |
| `equipment` | S | slug, name (T), description (T), image_path, **weight_applicable**, icon, color | Soft deletes |
| `exercise_categories`, `movement_patterns` | S | slug, name (T), description (T), icon, color, is_active, sort_order | Soft deletes |
| `exercises` | S | created_by, movement_pattern_id, slug, **name** and instruction fields (T), difficulty, **tracking_type** (weight_reps, reps, time, distance, distance_time, weight_time), mechanic, laterality, force, allow_substitution, video_url, thumbnail_path, seo_title/description (T), **status** (draft/published/archived), usage_count | Unique (gym_id, slug). Indexes: tracking_type, usage_count, (status, gym_id). Soft deletes. |
| `exercise_muscle` | C | exercise_id, muscle_group_id, **role** (primary/secondary/stabilizer), activation 0–100 | Unique pair. Index (muscle_group_id, role). |
| `equipment_exercise` | C | exercise_id, equipment_id, is_optional | Unique pair |
| `exercise_exercise_category` | C | exercise_id, exercise_category_id | Unique pair |
| `exercise_media` | C | media_id (upload) **or** external_url and provider, type, caption (T), language, duration, is_primary, status, sort_order | Index (exercise_id, status) |
| `exercise_relations` | C | related_exercise_id, **type** (alternative/progression/regression), reason, notes (T), sort_order | Unique (exercise, related, type) |

### Workouts, programs and logging (`2026_01_04_*`, `2026_01_05_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `workouts` | T | created_by, name (T), description (T), goal_id, difficulty, estimated_duration_minutes, `is_template`, template_category, status, **source_workout_id**, **program_id** (program-owned copy), **player_id** (per-player snapshot) | The ownership kind follows from program_id and player_id. Soft deletes. |
| `workout_exercise_groups` | C | workout_id, `group_key` ("A"), **group_type** (straight/superset/giant_set/circuit/emom/amrap), order, rounds, time_cap_seconds, emom_interval_seconds, rest_seconds | Unique (workout_id, group_key) |
| `workout_exercises` | C | exercise_id (**restrict on delete**), group_id, order, notes, coach_instructions, rest_seconds, allow_substitution (nullable = inherit), tempo | |
| `workout_sets` | C | `set_type` (warmup/working/failure/dropset/amrap/backoff), reps, min/max reps, weight_kg, min/max weight, percentage_1rm, rpe, rir, rest_seconds, tempo, duration_seconds, distance_m | Which metrics apply depends on the exercise's tracking_type |
| `programs` | T | name (T), description (T), goal_id, difficulty, duration_weeks, is_template, status (draft/published/archived), cover_media_id, **progression_rules** JSON, source_program_id | Soft deletes |
| `program_phases` | C | program_id, name (T), order | |
| `program_weeks` | C | program_id, phase_id, **week_number** (absolute), deload | Unique (program_id, week_number) |
| `program_days` | C | week_id, **day_number** 1–7, name (T), is_rest_day | Unique (week_id, day_number) |
| `program_day_workouts` | C | day_id, workout_id (program-owned copy), order | |
| `program_assignments` | T | program_id, player_id, assigned_by, start_date, end_date, timezone, **status** (active/paused/completed/cancelled/replaced), paused_at, paused_on, resumed_at, total_paused_days, replaced_by_id | **Unique (program_id, player_id, start_date)** = idempotency |
| `scheduled_workouts` | T | player_id, program_assignment_id (null = ad-hoc), program_day_id, **workout_id** (per-player snapshot), source_workout_id, `scheduled_date` (player-local), week/day numbers, **status** (scheduled/completed/partial/missed/skipped/cancelled), completed_workout_log_id | Indexes (player_id, scheduled_date), (gym_id, status, scheduled_date) |
| `workout_logs` | T | player_id, scheduled_workout_id, workout_id, started_at, completed_at, **status** (in_progress/completed/abandoned), duration_seconds, total_volume_kg, total_sets, total_reps, rpe_session, notes, **idempotency_key**, client timestamps | **Unique (player_id, idempotency_key)** |
| `workout_exercise_logs` | C | workout_log_id, exercise_id, workout_exercise_id (prescription), **substituted_from_exercise_id**, order, skipped | |
| `workout_set_logs` | C (denormalized player_id) | exercise_log_id, player_id, exercise_id, **set_number**, set_type, reps, weight_kg, duration, distance_m, rpe, rir, **volume_kg**, **estimated_1rm**, performed_at, is_pr | **Unique (exercise_log_id, set_number)** (retry-safe upsert). Index (player_id, exercise_id, performed_at). |
| `personal_records` | T | player_id, exercise_id, workout_log_id, workout_set_log_id, **type** (max_weight/max_reps/estimated_1rm/max_volume/max_distance/max_duration), value, unit, reps, weight_kg, previous_value, achieved_at | **Unique (workout_log_id, exercise_id, type)** |
| `progression_suggestions` | T | player_id, exercise_id, **scheduled_workout_id**, source_workout_log_id, program_assignment_id, rule, current/suggested weight, reason, details, status (pending/applied/dismissed), reviewed_by/at | Unique (scheduled_workout_id, exercise_id) |

### Progress, check-ins, habits and recovery (`2026_01_06_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `measurement_types` | S | slug (`body-weight` and `body-fat` are special), name (T), **unit_kind** (length/weight/percent/count/custom), default_unit, sort_order, is_active | Soft deletes |
| `player_measurements` | T | player_id, measurement_type_id, value (canonical), unit, measured_at, note, recorded_by | Index (player, type, date) |
| `progress_photos` | T | player_id, media_id (**private**), pose, custom_label, taken_on, weight_kg, notes, **visibility** (private/coach/gym), uploaded_by | Index (player_id, taken_on) |
| `check_in_forms` | T | name (T), description (T), frequency, custom_days, due_weekday, is_active | Soft deletes |
| `check_in_questions` | C | form_id, **type**, label (T), help_text (T), options, min, max, is_required, order, **metric_key** (maps answers to recovery or body weight) | |
| `check_in_assignments` | T | form_id, player_id, start_date, next_due_at, active, assigned_by | Unique (form_id, player_id) |
| `check_ins` | T | form_id, player_id, assignment_id, **due_at**, submitted_at, **status** (pending/overdue/submitted/reviewed/missed), coach_feedback, reviewed_by/at, reminded_at | Unique (assignment_id, due_at) (idempotent generation) |
| `check_in_answers` | C | check_in_id, question_id, value JSON, media_id (private photo) | Unique (check_in_id, question_id) |
| `habits` | T | name (T), description (T), icon, color, frequency, days, target_value, unit, metric_key, is_active | Soft deletes |
| `habit_assignments` | T | habit_id, player_id, target_override, start_date, end_date, active | |
| `habit_logs` | T | habit_assignment_id, player_id, **log_date**, value, completed, note | **Unique (assignment, log_date)** (upsert) |
| `recovery_logs` | T | player_id, **log_date**, sleep_hours, sleep_quality, soreness, fatigue, stress, mood (1–5), notes | Unique (player_id, log_date) |
| `daily_metrics` | T | player_id, date, **metric** (e.g. steps), value, **source** (`manual` or a wearable provider key) | Unique (player, date, metric, source) |
| `user_daily_activity` | U | user_id, date | Unique (user_id, date). Used for login streaks and inactivity alerts. |

### Scheduling (`2026_01_07_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `appointment_types` | S | slug, name (T), duration_minutes, color, is_active | Soft deletes |
| `appointments` | T | coach_id, player_id, appointment_type_id, **starts_at / ends_at (UTC)**, location, **status** (scheduled/confirmed/completed/cancelled/no_show), notes, cancelled_reason, created_by | Indexes (coach_id, starts_at), (player_id, starts_at) |
| `gym_classes` | T | name (T), description (T), coach_id, capacity, location, duration_minutes, color, is_active | Soft deletes |
| `class_sessions` | T | class_id, starts_at, ends_at, capacity (override), status | Unique (class_id, starts_at) |
| `class_bookings` | T | session_id, player_id, **status** (booked/waitlisted/cancelled/attended/no_show), booked_at, cancelled_at | **Unique (session_id, player_id)** |

### Communication (`2026_01_08_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `notifications` | U | uuid id, `type` (event key), `notifiable` morph, data, read_at | Laravel database channel |
| `notification_templates` | S | **event**, **channel** (in_app/mail/push), title (T), body (T), variables, action_url, is_active | Unique (gym_id, event, channel). A gym row overrides the platform row. |
| `notification_preferences` | U | user_id, event, channel, enabled | Unique (user, event, channel). A missing row means enabled. |
| `push_subscriptions` | U | user_id, type (webpush/fcm/apns), endpoint, **endpoint_hash** (unique), keys (encrypted), device_name, user_agent, last_used_at | |
| `conversations` | T | type (direct/group), title, created_by, **direct_key** ("minId:maxId"), last_message_at | Unique (gym_id, direct_key) (idempotent direct chats) |
| `conversation_participants` | C | conversation_id, user_id, role (member/admin), **last_read_message_id**, last_read_at, muted, joined_at, left_at | Unique (conversation, user) |
| `messages` | T | conversation_id, sender_id, body (plain text), type (text/image/file/system), edited_at | Soft deletes. Index (conversation_id, id). |
| `message_attachments` | C | message_id, media_id (private), sort_order | |
| `announcements` | T | author_id, title, body, **audience** (all/players/coaches/role/custom), role_id, user_ids, scheduled_at, sent_at, **status** (draft/scheduled/sending/sent), recipients_count | Soft deletes |

### Nutrition (`2026_01_09_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `food_categories` | S | slug, name (T), icon, color, is_active | Unique (gym_id, slug) |
| `serving_units` | S | technical **code** (g, ml, piece, cup…), name (T), **grams_equivalent** | Unique (gym_id, code) |
| `food_items` | S | name (T), brand, category_id, serving_size, serving_unit_id, **per-serving** calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, barcode, is_active, created_by | Unique (gym_id, barcode). Soft deletes. |
| `nutrition_targets` | T | player_id, calories, protein_g, carbs_g, fat_g, water_ml, **effective_from**, notes, set_by | Unique (player_id, effective_from) (history; the active target is the latest one ≤ date) |
| `meal_plans` | T | name, description, is_template, goal, cached total_calories / protein / carbs / fat, status | Soft deletes |
| `meal_plan_meals` | C | meal_plan_id, name, time_of_day, order, notes | |
| `meal_plan_items` | C | meal_plan_meal_id, food_item_id, quantity, serving_unit_id, notes, order, **computed macros (snapshot)** | |
| `meal_plan_assignments` | T | meal_plan_id, player_id, start/end date, active | At most one active per player (enforced in the service) |
| `nutrition_logs` | T | player_id, log_date, **meal_slot** (breakfast/lunch/dinner/snack), food_item_id **or** custom_name, quantity, serving_unit_id, server-computed macros, notes | |
| `water_logs` | T | player_id, log_date, amount_ml, logged_at | |

### Billing (`2026_01_10_000001`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `membership_plans` | T | name (T), description (T), price, currency, **billing_interval**, interval_count, duration_days, trial_days, features (T list), included_modules, max_sessions, is_public, is_active, self_cancel_allowed, sort_order, provider_price_id | Soft deletes (archive) |
| `memberships` | T | player_id, plan_id, **status** (pending/trial/active/paused/past_due/cancelled/expired), starts_at, ends_at, trial_ends_at, current_period_start/end, cancel_at_period_end, cancelled_at, cancellation_reason, paused_at, resume_at, past_due_at, expiring_notified_at, price, currency, coupon_id, provider, provider_subscription_id, auto_renew, notes | Soft deletes |
| `membership_events` | T | membership_id, type, from_status, to_status, meta, user_id, created_at | Status history (append-only) |
| `invoice_sequences` | T (PK = gym_id) | last_number | Locked `FOR UPDATE` for **gap-free numbering** |
| `invoices` | T | player_id, membership_id, **number**, **status** (draft/open/paid/void/uncollectible), issue/due date, subtotal, discount_total, tax_percent, tax_total, total, amount_paid, currency, coupon_id, notes, paid_at, voided_at, provider, provider_checkout_id | Unique (gym_id, number). Soft deletes. |
| `invoice_items` | C | invoice_id, description, quantity, unit_price, total, nullable **itemable** morph (e.g. `program_purchase`) | |
| `payments` | T | player_id, **payable** morph (membership/invoice/program_purchase), invoice_id, amount, currency, status, provider, **provider_payment_id** (unique), method, paid_at, failure_reason, refunded_amount, **idempotency_key** (unique), meta, recorded_by | |
| `refunds` | T | payment_id, amount, reason, status, provider_refund_id (unique), created_by | |
| `coupons` | T | **code** (stored uppercase), description (T), type (percent/fixed), value, currency, starts_at, expires_at, usage_limit, per_user_limit, times_redeemed, applicable_plan_ids, is_active | Unique (gym_id, code). Soft deletes. |
| `coupon_redemptions` | T | coupon_id, player_id, invoice_id, payment_id, discount_amount, redeemed_at | **Unique (coupon_id, invoice_id)** |
| `webhook_events` | U (`gym_id` nullable) | provider, **event_id**, type, payload_hash, payload (scrubbed of PII), status, attempts, processed_at, error | **Unique (provider, event_id)** |
| `platform_plans` | P | slug (unique), name (T), description (T), price, currency, interval, **max_coaches**, **max_players**, included_modules, trial_days, is_active | SaaS layer. Soft deletes. |
| `gym_subscriptions` | T (unique gym_id) | platform_plan_id, status, trial_ends_at, current period, cancelled_at, provider ids, notes | One per gym |

### Gamification (`2026_01_11_000001`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `point_rules` | S | **event_key**, name (T), points, xp, daily_cap, is_active | Unique (gym_id, event_key). A gym row overrides the platform row. |
| `points_transactions` | T | player_id, points, xp, event_key, **source_type**, **source_id**, rule_id, reason, created_by, created_at | **Unique (player_id, source_type, source_id, event_key)** (idempotent awards). Immutable ledger. |
| `levels` | S | number, name (T), min_xp, icon, color | Unique (gym_id, number). Gym levels replace platform levels entirely. |
| `badges` | S | slug, name (T), description (T), icon, color, tier, **criteria** JSON `{metric, operator, value, period}`, points_reward, is_active, is_secret | Soft deletes |
| `player_badges` | T | player_id, badge_id, awarded_at | Unique (player_id, badge_id) |
| `challenges` | T | created_by, coach_id, name (T), description (T), cover_image_path, **metric**, target_value, starts_at, ends_at, points_reward, visibility (public/invite), max_participants, status, finalized_at | Soft deletes |
| `challenge_participants` | T | challenge_id, player_id, progress, completed_at, rank, joined_at, invited_at | Unique (challenge_id, player_id) |
| `leaderboards` | T | name (T), metric, period, is_active, sort_order | Gym-configured boards |

### CMS and marketplace (`2026_01_12_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `cms_pages` | T | slug, title (T), **type** (page/home/legal/landing), template, status, published_at, **seo** JSON (translatable values), show_in_nav, nav_location, nav_order, preview_token (unique), preview_expires_at, created_by, updated_by | Unique (gym_id, slug). Soft deletes. |
| `cms_sections` | C | page_id, **type** (14 types), order, is_visible, **data** JSON (strict schema per type) | |
| `faq_categories` | T | slug, name (T), order | Unique (gym_id, slug) |
| `faqs` | T | category_id, question (T), answer (T), order, status | |
| `blog_categories` | T | slug, name (T), description (T), order | Unique (gym_id, slug) |
| `blog_tags` | T | slug, name (T) | Unique (gym_id, slug) |
| `blog_posts` | T | author_id, category_id, slug, title (T), excerpt (T), **content** (T, markdown), seo, cover_media_id, status (draft/scheduled/published/archived), published_at, reading_minutes, views_count | Unique (gym_id, slug). Soft deletes. |
| `blog_post_tag` | C | blog_post_id, blog_tag_id | |
| `contact_messages` | T | name, email, phone, subject, message, status (new/read/archived), ip, user_agent, read_at | |
| `marketplace_listings` | T | coach_id, program_id, slug, title (T), description (T), target_audience (T), cover_media_id, price, currency, duration_weeks, difficulty, included_features (locale lists), **status** (draft/pending_review/published/rejected/archived), rejection_reason, moderated_by/at, published_at, sales_count, rating_avg, rating_count | Unique (gym_id, slug). Soft deletes. |
| `program_purchases` | T | listing_id, user_id, player_id, **reference** (unique), price, currency, payment_id, status (pending/paid/refunded), purchased_at, access_granted_at, program_assignment_id, **paid_key** (unique: one paid purchase per user and listing) | |
| `program_reviews` | T | listing_id, user_id, **purchase_id** (unique), rating 1–5, title, body, status, verified_purchase, moderated_by/at | One review per purchase |
| `coach_payouts` | T | coach_id, period, amount, currency, status, paid_at, reference, notes | Bookkeeping only (no transfers) |

### Integrations, AI and privacy (`2026_01_13_*`)

| Table | Tenancy | Purpose and key columns | Relationships and notes |
|---|---|---|---|
| `gym_integrations` | T | **key**, is_enabled, **credentials** (`encrypted:array`, hidden, never audited), settings, status (connected/error/disabled), last_synced_at, last_tested_at, last_error | Unique (gym_id, key) |
| `ai_drafts` | T | user_id, player_id, **type** (workout_draft/progress_summary/exercise_alternatives/player_insight), input, output, status (pending/ready/failed/accepted/discarded), provider, model, tokens, error, reviewed_by/at | |
| `consents` | U | user_id, gym_id, type (terms/privacy/health_data/marketing/photos), version, accepted_at, ip, user_agent, revoked_at | Append-only ledger |
| `data_exports` | U | uuid (unique), user_id, gym_id, status, format, disk, path, size, error, completed_at, expires_at | Private disk. Expire after 7 days. |
| `privacy_deletions` | U | user_id, gym_id (no FK), requested_at, processed_at, mode (anonymize/delete), summary JSON | Audit trail that survives anonymization |

---

## Translatable JSON columns

These columns store `{"en": "...", "ar": "..."}`. The API outputs the string for the request locale. Admin `show` endpoints add `translations`, and writes accept a plain string (stored in the request locale) or a locale object.

| Area | Columns |
|---|---|
| Core | `gyms.description`, `features.name/description`, `experience_levels.name/description`, `training_goals.name/description`, `custom_fields.label/help_text` |
| People | `coaches.bio/specialization/headline` |
| Library | `muscle_groups.name/description`, `body_regions.name`, `equipment.name/description`, `exercise_categories.*`, `movement_patterns.*`, `exercises.name/description/instructions/setup_instructions/execution_instructions/breathing_instructions/common_mistakes/safety_notes/seo_title/seo_description`, `exercise_media.caption`, `exercise_relations.notes` |
| Training | `workouts.name/description`, `programs.name/description`, `program_phases.name`, `program_days.name` |
| Progress | `measurement_types.name`, `check_in_forms.name/description`, `check_in_questions.label/help_text`, `habits.name/description`, `appointment_types.name`, `gym_classes.name/description` |
| Communication | `notification_templates.title/body` |
| Nutrition | `food_categories.name`, `serving_units.name`, `food_items.name` (meal plan names are plain strings) |
| Billing | `membership_plans.name/description/features`, `coupons.description`, `platform_plans.name/description` |
| Gamification | `point_rules.name`, `levels.name`, `badges.name/description`, `challenges.name/description`, `leaderboards.name` |
| CMS | `cms_pages.title` (+ `seo` values), `faq_categories.name`, `faqs.question/answer`, `blog_categories.name/description`, `blog_tags.name`, `blog_posts.title/excerpt/content`, `marketplace_listings.title/description/target_audience/included_features`, translatable fields inside `cms_sections.data` |

MariaDB 10.4 stores JSON as `LONGTEXT` with a check constraint, and the schema avoids functional or JSON indexes. Search over translated names uses `JSON_EXTRACT`/`LIKE` on the `en`, `ar` and request locales.

---

## Indexes, constraints and soft deletes

### Foreign keys
- Every relationship is a real FK. A child of a tenant row **cascades on delete**, for example deleting a gym removes all of its data.
- Optional references (`coach_id`, `created_by`, `media_id`…) **null on delete**.
- Historical integrity is protected with **restrict**: `workout_exercises.exercise_id`, `workout_exercise_logs.exercise_id` and `workout_set_logs.exercise_id`. Exercises in use are soft-deleted or archived, never hard-deleted.
- `marketplace_listings.program_id` gets an FK only when `programs` exists at migrate time.

### Unique constraints used for idempotency and integrity

| Purpose | Constraint |
|---|---|
| Slugs per tenant | `(gym_id, slug)` on library, coach, CMS and listing tables. Platform-level slug uniqueness (NULL gym_id) is enforced in code. |
| One profile per user | `coaches.user_id`, `players.user_id` |
| Program assignment idempotency | `program_assignments (program_id, player_id, start_date)` |
| Workout log retries | `workout_logs (player_id, idempotency_key)`, `workout_set_logs (exercise_log_id, set_number)` |
| PR detection | `personal_records (workout_log_id, exercise_id, type)` |
| Check-in generation | `check_ins (assignment_id, due_at)` |
| Daily upserts | `habit_logs (habit_assignment_id, log_date)`, `recovery_logs (player_id, log_date)`, `daily_metrics (player_id, date, metric, source)`, `user_daily_activity (user_id, date)` |
| Booking | `class_bookings (session_id, player_id)`, `class_sessions (class_id, starts_at)` |
| Billing | `payments.idempotency_key`, `payments.provider_payment_id`, `refunds.provider_refund_id`, `invoices (gym_id, number)`, `coupons (gym_id, code)`, `coupon_redemptions (coupon_id, invoice_id)`, `webhook_events (provider, event_id)`, `gym_subscriptions.gym_id` |
| Gamification | `points_transactions (player_id, source_type, source_id, event_key)`, `player_badges (player_id, badge_id)`, `challenge_participants (challenge_id, player_id)` |
| Messaging | `conversations (gym_id, direct_key)`, `conversation_participants (conversation_id, user_id)`, `push_subscriptions.endpoint_hash` |
| Marketplace | `program_purchases.paid_key`, `program_reviews.purchase_id` |
| Settings and templates | `settings (gym_id, key)`, `notification_templates (gym_id, event, channel)`, `notification_preferences (user_id, event, channel)`, `gym_features (gym_id, feature_id)`, `gym_integrations (gym_id, key)` |

### Indexes
Every table has indexes on `gym_id`, on status columns, and on the main lookup and date columns. Notable composite indexes:
- `workout_set_logs (player_id, exercise_id, performed_at)`
- `scheduled_workouts (player_id, scheduled_date)` and `(gym_id, status, scheduled_date)`
- `personal_records (player_id, exercise_id, type, value)`
- `player_measurements (player_id, measurement_type_id, measured_at)`
- `appointments (coach_id, starts_at)`
- `messages (conversation_id, id)`
- `audit_logs (auditable_type, auditable_id)`

### Soft deletes
These tables use soft deletes:
- **Core and people:** `users`, `gyms`, `coaches`, `players`, `coach_notes`, `media`, `experience_levels`, `training_goals`
- **Library:** `muscle_groups`, `equipment`, `exercise_categories`, `movement_patterns`, `exercises`, `measurement_types`, `appointment_types`, `food_items`
- **Training and coaching:** `workouts`, `programs`, `check_in_forms`, `habits`, `gym_classes`
- **Communication:** `messages` (shown as "deleted"), `announcements`
- **Business:** `meal_plans`, `membership_plans` (archive), `memberships`, `invoices`, `coupons`, `platform_plans`
- **Engagement and content:** `badges`, `challenges`, `cms_pages`, `blog_posts`, `marketplace_listings`

Admin lists accept `?trashed=1`, and most resources have a `POST …/{id}/restore` endpoint. Account deletion soft-deletes the user after anonymization (see [modules/privacy.md](modules/privacy.md)).
