# Progress tracking & coach tools (M06 / M07) — backend

Route file: `backend/routes/api/v1/progress.php` · Migrations: `2026_01_06_*` (progress), `2026_01_07_*` (coach tools) ·
Seeder: `database/seeders/Modules/M06ProgressSeeder.php` · Tests: `tests/Feature/Progress/` (`php artisan test --filter=Progress`).

All routes use `auth:sanctum`, `tenant`, `SubstituteBindingsAfterTenant` (route-model binding runs **after** the tenant is set, so
cross-tenant ids return 404), and `RecordDailyActivity`.

## Access rules
- **Player portal** (`permission:portal.player`): own data only (`PlayerAccess::self`). Foreign ids → 404.
- **Coach portal** (`permission:portal.coach` + specific permission): assigned players only (`Player::isAccessibleBy`);
  staff with `players.view_all` (gym owner/manager) see all players of the gym. Not accessible → 404, missing permission → 403.
- Feature flags: `progress`, `checkins`, `habits`, `recovery`, `calendar`, `classes` (`feature:` middleware; disabled → 403).

## Tables
| Table | Notes |
|---|---|
| `measurement_types` | shared library (gym_id NULL = platform). `unit_kind` length\|weight\|percent\|count\|custom, `default_unit`, `sort_order`, softDeletes. Slugs `body-weight`, `body-fat` are special. |
| `player_measurements` | values stored canonical (kg, cm, %). Body-weight entries keep `players.weight_kg` = latest value. |
| `progress_photos` | `media_id` → **private** media (local disk, thumbnail by MediaService). pose, taken_on, weight_kg, visibility private\|coach\|gym. |
| `check_in_forms`, `check_in_questions`, `check_in_assignments`, `check_ins`, `check_in_answers` | builder + schedule + submissions. Answers: `value` JSON, `media_id` for photo answers (private). |
| `habits`, `habit_assignments`, `habit_logs` | logs unique (assignment, log_date). |
| `recovery_logs` | unique (player, log_date); sleep_hours, 1-5 scales. |
| `daily_metrics` | (player, date, metric, source) unique — manual now, wearables later (`source` = provider key). |
| `user_daily_activity` | (user_id, date) unique — login/activity streaks. |
| `appointment_types` | shared library. |
| `appointments` | UTC `starts_at/ends_at`, status = `App\Enums\AppointmentStatus` (scheduled→confirmed→completed / cancelled / no_show). |
| `gym_classes`, `class_sessions`, `class_bookings` | bookings unique (session, player); status booked\|waitlisted\|cancelled\|attended\|no_show. |

## Endpoints (prefix `/api/v1`)
Shared: `GET measurement-types`, `GET appointment-types` (active, for pickers).

**Admin** (`portal.admin`)
| Method | Path | Permission |
|---|---|---|
| CRUD | `/admin/measurement-types` (+ `POST reorder {ids}`, `POST {id}/restore`) | lookups.manage |
| CRUD | `/admin/appointment-types` | lookups.manage |
| CRUD | `/admin/classes`; `GET/POST classes/{id}/sessions`; `POST classes/{id}/sessions/generate {weekdays,time,weeks,start_date?,capacity?}`; `PATCH class-sessions/{id}` (cancel); `GET class-sessions/{id}/bookings`; `PATCH class-bookings/{id} {status}` | classes.manage + feature:classes |

**Coach** (`portal.coach`)
| Method | Path | Permission |
|---|---|---|
| GET | `/coach/dashboard` | portal.coach |
| GET | `/coach/alerts` (`filter[type]`, `filter[severity]`, `filter[player_id]`, `refresh=1`) | players.view |
| GET | `/coach/calendar?from&to` | calendar.view + feature:calendar |
| GET | `/coach/players/{player}/measurements`, `/summary`, `/series?type_ids[]=&from&to`, `/streaks` | progress.view |
| POST/PUT/DELETE | `/coach/players/{player}/measurements[/{id}]` | progress.manage |
| GET | `/coach/players/{player}/progress-photos`, `/{photo}`, `/compare` | photos.view (private photos hidden / 403) |
| GET | `/coach/players/{player}/habits?from&to` | progress.view + feature:habits |
| GET | `/coach/players/{player}/recovery`, `/recovery/trend?days`, `/daily-metrics?metric&from&to` | progress.view + feature:recovery |
| CRUD | `/coach/check-in-forms` (nested `questions[]`), `POST {id}/reorder {question_ids}`, `POST {id}/duplicate`, `POST {id}/assign {player_ids,start_date?}`, `GET {id}/assignments`, `DELETE check-in-assignments/{id}` | checkins.manage |
| GET/POST | `/coach/check-ins` (filters status, player_id, form_id, due_at range), `/{id}`, `POST /{id}/review {feedback}` | checkins.view |
| CRUD | `/coach/habits`, `POST habits/{id}/assign {player_ids,target_override?,start_date?,end_date?}`, `DELETE habit-assignments/{id}` | habits.manage |
| CRUD | `/coach/appointments`, `PATCH appointments/{id}/status {status,reason?}` (`override_availability` on create/update) | appointments.manage |

**Player** (`portal.player`)
`GET dashboard`, `GET streaks`, `GET calendar?from&to`;
`measurements` CRUD + `summary` + `series`; `progress-photos` (POST multipart `photo`, GET, PATCH visibility/metadata, DELETE, `compare?before_id&after_id` or `?pose&from&to`);
`goals` CRUD + `POST goals/{id}/achieve`;
`check-ins?scope=pending|history`, `GET check-ins/{id}`, `POST check-ins/{id}/submit` (`answers[<question_id>]`, multipart for photo questions);
`habits/today`, `habits/history?from&to`, `POST habits/{assignment}/log {date?,value?,completed?,note?}`;
`recovery` (GET list, POST upsert by `log_date`, PUT/DELETE `{id}`), `recovery/today`, `recovery/trend`, `daily-metrics` GET/POST;
`appointments` (GET, POST book if `calendar.player_booking_enabled`, GET `{id}`, POST `{id}/cancel`);
`classes/sessions`, `classes/bookings`, `POST classes/sessions/{id}/book|cancel`.

## Key JSON shapes
- Measurement item: `{id, type:{id,slug,name,unit_kind}, value, unit (canonical), display_value, display_unit, measured_at, note, recorded_by}`.
- Summary item: `{type, unit, display_unit, count, latest:{id,value,display_value,date}, previous, first, delta_previous(_display), delta_first(_display), delta_first_percent}`.
- Series: `[{type, unit (display), points:[{date, value}]}]`.
- Photo: `{id, pose, custom_label, taken_on, weight_kg, notes, visibility, url, thumbnail_url, url_expires_at, width, height}` — URLs are 30-min signed links, never paths.
- Calendar item: `{id:"appointment:12", type: appointment|workout|check_in|class, title, start, end, all_day, color, status, link, meta}`.
- Alert: `{type, severity: info|warning|critical, player:{id,name,avatar_url}, message_key:"alerts.<type>", data, created_at}`; types inactive, missed_workouts, overdue_checkins, low_compliance, weight_change, membership_expiring, new_prs.

## Behaviour & decisions
- **Units**: stored canonical; input may be `lb`/`in`; display follows `units.weight` (kg|lb) and `units.height` (cm|ft_in → in).
- **Check-in scheduling**: `checkins:generate` (scheduled **hourly** in `routes/console.php`, idempotent) creates check-ins `checkins.lead_days` before the due day (end of local due day, gym timezone), flips `pending→overdue` after due, `overdue→missed` after `checkins.missed_after_days`, and sends `checkin.due` once the gym-local hour ≥ `notifications.checkin_reminder_hour`. Hourly so every gym's reminder hour is honoured.
- **Submission**: answers validated per type (required, numeric range, rating 1-5 / scale 1-10 defaults, options, ISO date, image upload); photo answers stored as private media. Answers with `metric_key` update today's recovery log (sleep/energy/stress/soreness/mood mapped to 1-5) and `weight` records a body-weight measurement. Dispatches `CheckInSubmitted` after commit; notifies coach `checkin.submitted`; review notifies player `checkin.reviewed`.
- **Habits**: log is an upsert per date (completed auto = value ≥ target unless sent). Streaks count scheduled days only (weekly habits count weeks); today not yet done does not break a streak. Dispatches `HabitLogged`.
- **Streaks** (`StreakService`): workout (weeks + days, from `workout_logs.completed_at` when the table exists), habit (days with any completed habit), check-in (consecutive submitted), login (`user_daily_activity`).
- **`RecordDailyActivity` middleware**: other modules can add `\App\Http\Middleware\RecordDailyActivity::class` after `tenant`; it writes at most one row per user per local day and refreshes `players.last_activity_at` (used by the inactive alert).
- **Readiness**: weighted average of normalized inputs using `recovery.readiness_weights` (missing inputs renormalize weights); returns `is_estimate: true` + localized disclaimer — never medical.
- **Appointments**: overlap check against scheduled/confirmed appointments under a coach row lock; must fit a slot in `coaches.availability` (gym-local, `{mon:[["07:00","12:00"]]}`; empty = unrestricted) unless staff passes `override_availability`. Players always respect availability; cancel cutoff `calendar.player_cancel_cutoff_hours`.
- **Classes**: book/cancel lock the session row (`lockForUpdate`) → no overbooking; full sessions waitlist; cancelling a booked seat promotes the oldest waitlisted booking (`class.booked` notification).
- **Alerts** cached 5 min per coach; each source guarded (`Schema::hasTable` / `class_exists`). Dashboards compute each section independently and return `null` for a failing/absent module — never 500.

## Settings added
`calendar.player_booking_enabled` (bool, true), `calendar.player_cancel_cutoff_hours` (int, 2), `checkins.lead_days` (int, 2), `checkins.missed_after_days` (int, 7). Uses existing: `units.*`, `privacy.progress_photo_default_visibility`, `notifications.checkin_reminder_hour`, `recovery.readiness_weights`, `alerts.*`.

## Notification templates (platform, en+ar, in_app+mail)
`checkin.due`, `checkin.submitted`, `checkin.reviewed`, `appointment.booked`, `appointment.cancelled`, `class.booked`.

## Demo data (Iron House)
12 weeks of body weight/waist for Jordan & Maya; "Weekly Check-in" (9 questions) assigned to Alex's players with 6 weeks of history; habits Water 3000 ml / Steps 10000 / Sleep 8 h / Stretching 10 min with 3 weeks of logs; 14 days of recovery logs & steps; 6 appointments in the next 2 weeks; classes "HIIT Express" & "Strength Foundations" with sessions and bookings (classes feature is off by default — enable per gym).
