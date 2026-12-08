# Gamification module (points, XP, levels, badges, challenges, leaderboards)

Feature flags: `gamification` (points, levels, badges, leaderboards) and `challenges`.

Permissions: admins need `gamification.manage` (challenges also accept `challenges.manage`); coaches need `challenges.manage`.

## Tables (migration `2026_01_11_000001`)
- `point_rules` (shared library: `gym_id` NULL = platform default; a gym row with the same `event_key` overrides it).
- `points_transactions`, an immutable ledger. It is unique on (player_id, source_type, source_id, event_key), which keeps awards idempotent.
- `levels` (shared library). If a gym has any level rows of its own, it uses only those; otherwise it uses the platform levels.
- `badges` (shared library, criteria JSON) and `player_badges` (unique per player and badge).
- `challenges` and `challenge_participants` (unique per challenge and player).
- `leaderboards`, the gym's own configuration.

`source_type` is a technical key (`workout_log`, `personal_record`, `check_in`, `habit_log`, `challenge`, `badge`, `daily_login`, `manual`). It is deliberately not a morph alias, so other modules stay optional.

## Points flow
1. The `App\Listeners\Gamification\AwardActivityPoints` listener (auto-discovered) handles `WorkoutCompleted`, `PersonalRecordCreated`, `CheckInSubmitted` and `HabitLogged`. It reads only `player_id` and the model id, runs inside the player's gym, and never throws.
2. `PointsService::award($player, $eventKey, $sourceType, $sourceId)` applies the rule: points, XP and an optional `daily_cap` per player per day. It does nothing when the `gamification` feature is off. A duplicate source does nothing because of the unique key.
3. After the commit, the queued job `RefreshPlayerGamification` runs `ChallengeService::refreshForPlayer` and then `BadgeEvaluator::evaluate`.

`login.daily` is awarded when the player opens `GET /player/gamification`, at most once per day (the source id is the date as Ymd).

## Badge rule engine (no badge-specific code)
`criteria = {metric, operator: gte|gt|eq, value, period: all_time|30d|7d}`.

The metrics come from `MetricResolver`:

| Metric | Source |
|---|---|
| `workouts_completed` | `workout_logs` with `status=completed` |
| `prs_total` | `personal_records` |
| `streak_days` | consecutive days with a completed workout |
| `checkins_submitted` | `check_ins` with `submitted_at` set |
| `habit_logs` | `habit_logs` with `completed=1` |
| `points_total` | sum of `points_transactions` |
| `challenge_wins` | challenge participations with `completed_at` set (target reached) |

Each metric checks that its table exists (`Schema::hasTable` / `hasColumn`); if a module is missing, the metric is 0.

A badge is awarded once. Badges can carry a `points_reward`. Each award sends a `badge.earned` notification. Secret badges are hidden from the locked list.

## Levels
Level = the highest level whose `min_xp` is at or below the player's total XP. Progress to the next level is `{xp_into_level, xp_needed, percent}`.

If there are no level rows at all, the fallback is `floor(xp / gamification.xp_per_level) + 1`. The seeder creates 10 platform levels, Rookie to Legend, in English and Arabic.

## Challenges
- Fields: metric (any resolver metric, or `custom`), target_value, starts_at, ends_at, points_reward, visibility (`public` | `invite`), max_participants, status (`draft` | `active` | `completed` | `cancelled`).
- Automatic progress is the metric counted between `starts_at` and `min(ends_at, now)`. `custom` progress is set manually by staff.
- `completed_at` is set when progress first reaches the target. Ranks use standard competition ranking.
- Invite-only challenges: staff add the player first, then the player joins. Coaches see only the challenges they created and can invite only their own players.
- `challenges:finalize` (hourly) finalizes ended challenges: final progress and ranks, status `completed`, and points for everyone who completed. That is `points_reward`, or the `challenge.completed` rule when the reward is 0, idempotent per player and challenge. The command also refreshes running challenges.

## Leaderboards
`GET /leaderboards?metric=points|xp|workouts|prs|streak|challenge:{id}&period=week|month|all_time&limit=20`
- Only players who opted in are listed: `players.preferences.leaderboard_opt_in`, defaulting to the setting `gamification.leaderboard_opt_in_default`. Players toggle it with `PUT /player/gamification/privacy`.
- Names are shown as first name plus last initial ("Jordan R.").
- `GET /leaderboards/boards` returns the gym's active boards from the `leaderboards` table (admin CRUD).

## Endpoints (`routes/api/v1/gamification.php`)
| Method | Path | Guard |
|---|---|---|
| CRUD | admin/point-rules, admin/levels, admin/badges, admin/leaderboards | feature:gamification + gamification.manage |
| CRUD | admin/challenges (POST/PUT, multipart `cover_image`) | feature:challenges + gamification.manage\|challenges.manage |
| POST | admin/challenges/{id}/invite `{player_ids}`, /progress `{player_id, progress}`, /finalize; DELETE /participants/{playerId} | same |
| CRUD | coach/challenges (own only), /invite (own players), /progress, /finalize | feature:challenges + challenges.manage |
| GET | player/gamification | feature:gamification |
| GET | player/gamification/transactions (paginated) | feature:gamification |
| PUT | player/gamification/privacy `{leaderboard_opt_in}` | feature:gamification |
| GET | player/challenges `?scope=available\|mine\|completed`, player/challenges/{id} | feature:challenges |
| POST | player/challenges/{id}/join, /leave | feature:challenges |
| GET | leaderboards, leaderboards/boards | feature:gamification |

For library rows (point rules, levels, badges), a gym admin creates and edits only the gym's own rows. Platform rows return 403 unless the user is a super admin; a super admin working without `X-Gym-Id` creates platform rows.

## JSON shapes
- **Player summary** (`GET /player/gamification`): `{points, xp, level{id, number, name, min_xp, icon, color}, next_level|null, level_progress{xp_into_level, xp_needed, percent}, badges{earned[Badge + awarded_at], locked[Badge + progress{current, target, percent, met}], earned_count, total_count}, recent_transactions[{id, points, xp, event_key, source_type, source_id, reason, created_at}], leaderboard_opt_in}`.
- **Badge**: `{id, slug, name, description, icon, color, tier, points_reward, is_secret}`. The admin version adds `criteria, is_active, sort_order, is_global, editable, awarded_count, translations`.
- **Leaderboard**: `{metric, period, total_participants, entries[{rank, player_id, display_name, avatar_url, value, is_me}], me|null, viewer_opted_in}`.
- **Challenge**: `{id, name, description, cover_image_url, metric, target_value, starts_at, ends_at, points_reward, visibility, max_participants, status, is_open, participants_count, creator{id, name}?, coach_id, my_participation{joined_at, invited_at, progress, percent, completed_at, rank}|null (player endpoints), top_participants[{player_id, display_name, progress, rank, completed_at, joined_at}]? (show endpoints), created_at}`. Staff responses add `translations` and `finalized_at`, and show full names in `top_participants`; players see "First L.".

## Settings
`gamification.points_per_workout`, `points_per_pr`, `points_per_checkin`, `points_per_habit` (new), `points_per_challenge` (new), `points_daily_login` (new), `xp_per_level`, `leaderboard_opt_in_default`.

These settings seed the platform point rules (XP = points × 10). After seeding, edit the rules themselves in Admin.

## Notifications
`badge.earned` and `challenge.joined`. Templates for in_app and mail, in English and Arabic, are created by `M11GamificationSeeder`.

## Seeder `M11GamificationSeeder`
- **Always:** 6 point rules, 10 levels and 15 badges, among them First Workout, 10/50/100 Workouts, Monthly Grinder, First PR, 10 PRs, 7- and 30-day streaks, Check-in Champion, Hydration Hero, Point Collector, Challenge Winner and Veteran, and one secret badge. Also the notification templates.
- **Demo (Iron House):** three leaderboards (Weekly Points, Monthly Workouts, All-time PRs); most players opted in; challenges "30 Workouts in 60 Days" and "December Consistency", each with 6 participants.
- **History replay:** points are replayed from existing workout, PR, check-in and habit history, only for tables that exist, idempotently. Badges are then evaluated.

## Missing integration
- Points depend on the other modules dispatching their domain events after commit. Training, progress and habits already dispatch them; checking this is still worthwhile.
- `streak_days` counts workouts only; habits and check-ins do not extend a streak.
- Daily login is awarded from the gamification summary endpoint. If the auth module later emits a login event, a listener could award it there.
- With `QUEUE_CONNECTION=database`, badge evaluation and challenge progress need a queue worker (`php artisan queue:work`).
