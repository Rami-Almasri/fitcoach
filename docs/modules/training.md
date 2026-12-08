# Training engine (M04/M05)

Workouts, templates, programs, assignment & scheduling, workout execution/logging, PRs, volume, exercise history,
compliance, progression suggestions, muscle-recovery estimate. Backend only.

Route file: `backend/routes/api/v1/training.php` · Migrations: `2026_01_04_000001/2` (workouts, logs, PRs),
`2026_01_05_000001` (programs, assignments, schedule, suggestions) · Seeder: `Modules/M04TrainingSeeder.php` ·
Services: `app/Services/Training/*` · Lang: `lang/{en,ar}/training.php` · Morph aliases: `config/morph/training.php`.

## Tables
| table | notes |
|---|---|
| `workouts` | gym-owned, translatable `name`/`description`, `is_template`, `template_category`, `status` draft/active/archived, `source_workout_id`, softDeletes. **Ownership kind**: library/template (`program_id` & `player_id` NULL), program-owned copy (`program_id`), per-player snapshot (`player_id`). |
| `workout_exercise_groups` | `group_key` ("A"), `group_type` straight/superset/giant_set/circuit/emom/amrap, `rounds`, `time_cap_seconds`, `emom_interval_seconds`, `rest_seconds`. Unique (workout, key). |
| `workout_exercises` | `exercise_id`, `group_id`, `order`, notes, coach_instructions, `rest_seconds` (NULL → setting), `allow_substitution` (NULL → inherit exercise), tempo. |
| `workout_sets` | set_type warmup/working/failure/dropset/amrap/backoff + metrics. Metrics accepted depend on the exercise `tracking_type` (see below). |
| `programs` → `program_phases` → `program_weeks` (absolute `week_number`, `deload`) → `program_days` (`day_number` 1–7, `is_rest_day`) → `program_day_workouts` | `progression_rules` JSON, `status` draft/published/archived, `cover_media_id`, softDeletes. |
| `program_assignments` | unique (program_id, player_id, start_date) = idempotency. status active/paused/completed/cancelled/replaced, `paused_on`, `total_paused_days`, `replaced_by_id`. |
| `scheduled_workouts` | player, assignment (nullable for ad-hoc), `workout_id` = per-player snapshot, `scheduled_date` (player-local date), week/day numbers, status scheduled/completed/partial/missed/skipped/cancelled, `completed_workout_log_id`. |
| `workout_logs` | status in_progress/completed/abandoned, stored totals (volume, sets, reps, duration), `rpe_session`, unique (player_id, idempotency_key), client timestamps. |
| `workout_exercise_logs` | exercise, link to prescription, `substituted_from_exercise_id`, `skipped`. |
| `workout_set_logs` | unique (exercise_log_id, set_number) → retry-safe upsert. Denormalized `player_id`, `exercise_id`, `performed_at` (+ computed `volume_kg`, `estimated_1rm`, `is_pr`). Index (player_id, exercise_id, performed_at). |
| `personal_records` | type max_weight/max_reps/estimated_1rm/max_volume/max_distance/max_duration, value/unit (kg, reps, m, s), previous_value. Unique (workout_log_id, exercise_id, type) → idempotent detection. |
| `progression_suggestions` | target `scheduled_workout_id` + exercise (unique), rule, reason, current/suggested weight, status pending/applied/dismissed. |

Tracking-type field map (prescription / log): `weight_reps` reps, min/max reps, weight, min/max weight, %1RM, RPE, RIR / reps, weight, RPE, RIR · `reps` reps, min/max, RPE / reps, RPE · `time` duration · `distance` distance · `distance_time` distance+duration · `weight_time` weight (+range)+duration / weight+duration. Common: set_type, order, rest_seconds, tempo, notes. Non-applicable non-null metrics → 422 (`exercises.{i}.sets.{j}.{field}` or `{field}` for logs).

## Key decisions
- **Snapshots.** Programs never reference library workouts: referencing a template/library workout in a program save deep-copies it into a program-owned workout (one copy per source per save). Assignment deep-copies each day workout again into a per-player snapshot for every scheduled session, inside a transaction. Template/program edits never change in-flight plans; coaches edit a player's session by editing its snapshot (`PUT /coach/workouts/{snapshotId}`).
- **Nested save** is one transaction: groups matched by key, exercises diffed by `id` (update/create/delete), sets replaced per exercise.
- **Idempotency.** Assign: unique (program, player, start_date) (re-assigning a cancelled/replaced one reactivates & regenerates). Ad-hoc workout assign: same source/player/date returns existing. Start log: idempotency_key or existing in-progress log for that scheduled workout. Set upsert: natural key. Complete: row lock + status guard + PR unique key; second call returns 200 with `meta.newly_completed=false`.
- **Events/notifications** are dispatched after commit (`DB::afterCommit`): `ProgramAssigned` + `program.assigned` (player), `workout.assigned` (player), `WorkoutCompleted` + `workout.completed` (player's coach), `PersonalRecordCreated` per record + one aggregated `pr.created` (player).
- **PRs**: strict improvement over the best of the player's *previous* completed logs; the first-ever performance is a baseline (no PR spam). Warmups never count. e1RM (Epley/Brzycki per `workout.one_rm_formula`) only for 1–12 reps; stored per set at log time.
- **Completed vs partial**: completed when nothing skipped and each prescribed exercise has ≥ its prescribed working sets; otherwise partial.
- **Substitution**: exercise.allow_substitution AND prescription override ≠ false AND (setting `workout.allow_player_substitution` OR prescription override = true, i.e. coach explicitly allowed); substitute must be an `alternative` relation of the original or share a primary muscle; not after sets are logged. Substituting back to the original reverts.
- **Dates/timezones**: scheduled dates are player-local (user.timezone → gym timezone). Pause records the local date; resume shifts every still-scheduled row dated ≥ pause date by the paused days and extends `end_date`. Paused assignments' sessions are hidden from today/schedule and never marked missed. Cancel/replace marks future scheduled rows `cancelled`. Multiple concurrent assignments per player are allowed.
- **Missed**: `training:mark-missed` (hourly, `routes/console.php`) marks rows dated before the player's local today; skips paused assignments and sessions with an in-progress log.
- **Compliance** (`ComplianceService`): due rows only (resolved or dated before today). `completed_over_assigned` or `completed_or_partial_over_assigned` with `compliance.partial_weight`. Past-dated still-scheduled rows count as missed.
- **Volume** (`TrainingVolumeService`): warmups excluded; exercise volume only where `tracksWeight()` (others report sets/duration/distance); muscle volume primary 1.0, secondary `workout.secondary_muscle_volume_factor` (new setting, default 0.5).
- **Progression** (`ProgressionService`, gated by `workout.progression_enabled`): rules evaluated in order, first match wins: `rpe_cap {max_rpe, action hold|decrease, decrease_kg}`, `repeat_on_fail`, `double_progression {increase_kg, when all_sets_hit_max_reps|all_sets_hit_target_reps}`, `linear {increase_kg}`. Produces a pending suggestion for the next scheduled session containing the exercise (skipped if that session already prescribes the load). Never auto-applied; apply rewrites the working-set loads of that session's snapshot.
- **Recovery estimate** (`MuscleRecoveryService`): window = muscle.recovery_hours ?? `workout.muscle_recovery_hours`, scaled by weighted sets (≥10 ×1.25, ≥6 ×1.0, else ×0.8); fresh ≥100 %, recovering ≥50 %, fatigued <50 %. Always `is_estimate: true` + `disclaimer_key`.
- **Access**: gym admins (`portal.admin`) manage everything; coaches see gym templates + own content and manage own content; program copies follow the program, player snapshots follow player access. Player route ids resolve inside controllers (tenant scope → 404, relationship → 403).
- `ExerciseHistoryService::summaryFor(Exercise, User)` is the contract used by the exercise-library detail endpoint.
- Admin dashboard widgets: skipped — `app/Contracts/DashboardWidget.php` did not exist.

## Endpoints (all under `/api/v1`, `auth:sanctum` + `tenant`)
Coach: prefix `/coach`, `permission:portal.coach`, `feature:training` (programs also `feature:programs`). Admin mounts: `/admin/workout-templates` (same WorkoutController, forces `is_template`) and `/admin/programs`, `permission:portal.admin`.

| method | path | permission |
|---|---|---|
| GET/POST | `/coach/workouts` (`?search, filter[is_template|status|difficulty|goal_id|template_category|created_by|mine], sort, trashed`) | workouts.view / workouts.create |
| GET/PUT/DELETE | `/coach/workouts/{id}` | workouts.view / update / delete |
| POST | `/coach/workouts/{id}/duplicate`, `/convert {to: template|workout}` | workouts.create |
| POST | `/coach/workouts/{id}/archive`, `/restore` | workouts.update |
| POST | `/coach/workouts/{id}/assign {player_id, date, notes}` | workouts.assign |
| GET/POST | `/coach/programs` | programs.view / create |
| GET/PUT/DELETE | `/coach/programs/{id}` | programs.view / update / delete |
| POST | `/coach/programs/{id}/publish`, `/archive`, `/restore` | programs.update |
| POST | `/coach/programs/{id}/duplicate` | programs.create |
| POST | `/coach/programs/{id}/weeks` (week payload, optional `phase_id`, `week_number`) | programs.update |
| POST | `/coach/programs/{id}/weeks/{weekId}/copy {target_week_numbers[], load_increase_percent, cumulative=true, round_to_kg=0.5, phase_id}` | programs.update |
| POST | `/coach/programs/{id}/assign {player_ids[], start_date, timezone?, notes?}` | programs.assign |
| GET | `/coach/assignments/{id}`; POST `/pause`, `/resume`, `/cancel`, `/replace {program_id, start_date?, notes?}` | programs.assign |
| PATCH | `/coach/scheduled-workouts/{id}/reschedule {date}` | workouts.assign |
| GET | `/coach/progression-suggestions` (default pending); POST `/{id}/apply {weight_kg?}`, `/{id}/dismiss` | programs.assign |
| GET | `/coach/training/compliance?from&to` (roster aggregate) | players.view |
| GET | `/coach/players/{player}/training` (overview), `/assignments`, `/scheduled-workouts?from&to`, `/workout-logs`, `/workout-logs/{log}`, `/exercises/{exercise}/history`, `/stats/volume`, `/stats/compliance` | players.view |

Player: prefix `/player`, `permission:portal.player` + `permission:training.log`, `feature:training`.

| method | path |
|---|---|
| GET | `/player/today`, `/player/schedule?from&to`, `/player/history` |
| GET | `/player/scheduled-workouts/{id}`; POST `/player/scheduled-workouts/{id}/skip {reason?}` |
| GET/POST | `/player/workout-logs` (list filters: `status, completed_at[from|to], exercise_id, muscle_id, program_assignment_id`) / start |
| GET | `/player/workout-logs/{log}` |
| PUT | `/player/workout-logs/{log}/sets`; DELETE `/player/workout-logs/{log}/sets/{setId}` |
| POST | `/player/workout-logs/{log}/exercises {exercise_id}` (extra exercise), `/exercises/{exerciseLog}/skip {skipped?}`, `/exercises/{exerciseLog}/substitute {exercise_id}` |
| POST | `/player/workout-logs/{log}/complete`, `/abandon` |
| GET | `/player/exercises/{exercise}/history`, `/player/personal-records?current=1`, `/player/stats/volume?period=day|week|month&group=exercise|muscle&from&to&program_assignment_id&phase_id`, `/player/stats/training-summary`, `/player/stats/compliance`, `/player/recovery/muscles` |

## Settings used
`workout.default_rest_seconds`, `workout.rest_timer_step_seconds`, `workout.rest_timer_sound`, `workout.allow_player_rest_override`, `workout.allow_player_substitution`, `workout.pr_types`, `workout.one_rm_formula`, `workout.progression_enabled`, `workout.muscle_recovery_hours`, `workout.secondary_muscle_volume_factor` (added), `compliance.formula`, `compliance.partial_weight`, `localization.first_day_of_week`.

## Seeder
`M04TrainingSeeder`: always seeds platform notification templates (en+ar, in_app+mail) for `workout.assigned`, `workout.completed`, `pr.created`, `program.assigned` (never overwrites edits). Demo (non-production, Iron House, needs M03 exercises by slug — skips gracefully): templates Push A, Pull A, Legs A, Upper, Lower, Full Body Beginner, Metabolic Circuit (supersets/circuit); program templates "12-Week Hypertrophy" (3 phases, progressive weeks via copy-week, deload week 12), "Beginner Strength 8 Weeks", "Fat Loss Conditioning 6 Weeks"; Jordan gets the hypertrophy program from ~3 weeks ago with history logged through the real services (PRs, partials, missed via the command, progression suggestions); Maya, Ethan (Alex) and Liam (Layla) get programs starting this week.
