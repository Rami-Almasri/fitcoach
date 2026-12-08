# Module: Admin foundation, people & system administration (M02)

Backend only. Routes: `backend/routes/api/v1/admin.php` (prefix `admin`, `auth:sanctum` + `tenant` + `permission:portal.admin`) and `backend/routes/api/v1/coach_players.php` (prefix `coach`, `permission:portal.coach`). All paths below are relative to `/api/v1`.

## Tables
- `coach_notes` (migration `2026_01_02_000010`): gym_id, player_id, author_id, nullable morph `notable` (workout log, check-in, ...), body, is_pinned, timestamps, softDeletes. Private staff notes. They are never shown to players and never copied into audit logs (`$auditExclude = ['body']`).
- Uses the existing core tables: gyms, users, coaches, players, player_goals, roles/permissions, settings, features/gym_features, custom_fields/custom_field_values, experience_levels, training_goals, audit_logs.
- Morph alias: `coach_note` (`config/morph/admin.php`).

## Endpoints

### Platform (super admin only: gate `admin.platform`)
| Method | Path | Permission |
|---|---|---|
| GET | admin/gyms (search name/slug/email/city; filter status, country, created_at; sort name, slug, status, created_at, city, country; `trashed=1`) | platform |
| POST | admin/gyms (`GymProvisioningService::provision`, optional `owner{first_name,last_name,email,phone,password?,send_invite}`) | platform |
| GET/PUT/PATCH/DELETE | admin/gyms/{gym} | platform |
| POST | admin/gyms/{gym}/restore, /suspend `{reason}`, /activate | platform |
| POST/DELETE | admin/gyms/{gym}/media/{logo\|favicon\|cover} (multipart `file`) | platform |
| GET/PUT | admin/gyms/{gym}/features `{features:{key:bool\|null}}` (null removes the override) | platform |
| GET | admin/features | platform + features.manage |
| PUT/PATCH | admin/features/{feature} `{default_enabled,is_active,name,description,group,sort_order}` | platform + features.manage |
| GET/POST | admin/role-templates | platform |
| GET/PUT/DELETE | admin/role-templates/{role}; POST …/{role}/duplicate | platform |
| GET | admin/system/health | platform + system.health |

### My gym
| Method | Path | Permission |
|---|---|---|
| GET | admin/my-gym | gyms.view |
| PUT/PATCH | admin/my-gym (no slug, status or trial; `branding` also needs branding.manage) | gyms.update |
| GET | admin/my-gym/onboarding | gyms.view |
| POST/DELETE | admin/my-gym/media/{logo\|favicon\|cover} | branding.manage |

### Dashboard
| GET | admin/dashboard (`?widgets=totals,alerts` returns a subset) | dashboard.admin |

### Coaches
| Method | Path | Permission |
|---|---|---|
| GET | admin/coaches (search name/email/phone/slug; filter status, is_public, accepts_new_clients, created_at, hire_date; sort name, created_at, hire_date, status, years_experience, players_count; `trashed`) | coaches.view |
| POST | admin/coaches (multipart allowed: `avatar`) | coaches.create |
| GET | admin/coaches/{coach}, admin/coaches/{coach}/players | coaches.view |
| PUT/PATCH | admin/coaches/{coach} | coaches.update |
| POST | admin/coaches/{coach}/avatar, /suspend, /activate, /invite | coaches.update |
| DELETE | admin/coaches/{coach} (players are unassigned and kept) | coaches.delete |
| POST | admin/coaches/{coach}/restore | coaches.delete |

### Players (admin: `admin/…`, coach portal: `coach/…`)
Every query uses `Player::accessibleBy()`. `PlayerPolicy` checks each record: a coach reaches only the players assigned to them unless they have `players.view_all`. A player from another gym returns 404.
| Method | Path | Permission |
|---|---|---|
| GET | {portal}/players (search name/email/phone/notes; filter status, coach_id (`none`), experience_level_id, primary_goal_id, gender, tags, created_at, start_date, last_activity_at, inactive_days; sort created_at, name, email, status, start_date, last_activity_at, date_of_birth; `trashed`) | players.view \| players.view_all |
| POST | {portal}/players (on the coach portal the player is auto-assigned to the acting coach; `coach_id` needs players.assign_coach) | players.create |
| GET | {portal}/players/{player} | view (policy) |
| PUT/PATCH | {portal}/players/{player} | players.update + relationship |
| POST | {portal}/players/{player}/avatar, /suspend, /activate | players.update + relationship |
| PUT | {portal}/players/{player}/coach `{coach_id\|null, force?}` (same gym, capacity check) | players.assign_coach |
| GET | {portal}/players/{player}/activity (audit timeline; values scrubbed; notes excluded) | view (policy) |
| GET/POST/GET/PUT/DELETE | {portal}/players/{player}/goals[/{goal}] | view / players.update |
| POST | admin/players/{player}/invite | players.update |
| DELETE / POST | admin/players/{player}, admin/players/{player}/restore | players.delete |
| POST | admin/players/bulk `{action: activate\|suspend\|assign_coach\|delete, ids[], coach_id?}` | per action: players.update / assign_coach / delete |
| POST | admin/players/import (multipart `file`, `send_invites`, `dry_run`, `async`) | players.import + players.create |
| GET | admin/players/import/{uuid} (status of an async import) | players.import |
| GET | admin/players/import/template | players.import |
| GET | admin/players/export (streamed CSV, uses the same filters as the list) | players.export |
| GET/POST/GET/PUT/DELETE | coach/players/{player}/notes[/{note}] (only the author, or staff with players.view_all, can edit) | notes.manage + relationship |

### Users, roles & permissions
| Method | Path | Permission |
|---|---|---|
| GET | admin/users (search; filter status, role (id or name), type coach\|player\|staff, created_at, last_login_at, gym_id on the platform view), admin/users/{user} | users.view |
| PUT | admin/users/{user}/roles `{roles:[ids]}` (not allowed on your own account) | roles.manage + users.update |
| POST | admin/users/{user}/suspend, /activate | users.update |
| GET | admin/permissions (grouped; flags `platform_only`, `grantable`) | roles.manage |
| GET/POST | admin/roles | roles.manage |
| GET/PUT/DELETE | admin/roles/{role} (DELETE `{reassign_to?}`) | roles.manage |
| POST | admin/roles/{role}/duplicate `{name?}` | roles.manage |

### Settings, lookups, custom fields, audit
| Method | Path | Permission |
|---|---|---|
| GET | admin/settings (`?group=`) | settings.manage |
| PUT | admin/settings `{values:{key:value}}` | settings.manage |
| POST | admin/settings/reset `{keys:[]}` | settings.manage |
| GET/POST | admin/experience-levels, admin/training-goals | lookups.manage |
| GET/PUT/DELETE | …/{id}; POST …/{id}/restore; POST …/reorder `{ids}` | lookups.manage (only rows you can edit) |
| GET | lookups?types=experience_levels,training_goals,languages | any authenticated tenant user |
| GET/POST | admin/custom-fields (filter entity_type, type, is_active…) | custom_fields.manage |
| GET/PUT/DELETE | admin/custom-fields/{id}; POST admin/custom-fields/reorder | custom_fields.manage |
| GET | admin/custom-fields/definitions/{player\|coach} (field definitions for forms) | portal.admin |
| GET | admin/audit-logs (search; filter action (supports `prefix.*`), user_id, auditable_type, auditable_id, created_at, gym_id on the platform view), admin/audit-logs/{id} | audit.view |

## Response shapes (key fields)
- **Gym list**: id, name, slug, email, phone, city, country, status, logo_url, timezone, currency, locale, coaches_count, players_count, active_players_count, trial_ends_at, suspended_at, created_at, updated_at, deleted_at.
- **Gym show** adds: description, address, website, favicon_url, cover_url, social_links, business_hours `{mon:{closed,open,close}}`, branding (raw), resolved_branding, suspension_reason, onboarding, counts `{coaches,players,active_players,users}`, translations `{description}`.
- **Coach list**: id, gym_id, user_id, slug, name, first_name, last_name, email, phone, avatar_url, user_status, status, specialization, years_experience, hire_date, is_public, accepts_new_clients, max_clients, players_count, active_players_count, created_at, updated_at, deleted_at.
- **Coach show** adds: bio, certifications `[{name,issuer,year}]`, social_links, availability `{mon:[["09:00","12:00"]]}`, roles `[{id,name}]`, custom_fields `{key:value}`, stats `{assigned_players, active_players, new_players_30d, max_clients, capacity_percent, at_capacity, …extensions}`, translations `{bio, specialization}`.
- **Player list**: id, gym_id, user_id, name, first_name, last_name, email, phone, avatar_url, user_status, status, coach_id, coach `{id,name,avatar_url}`, experience_level_id, experience_level `{id,name,slug}`, primary_goal_id, primary_goal `{id,name,slug,icon,color}`, gender, date_of_birth, age, height_cm, weight_kg, start_date, tags, last_activity_at, created_at, updated_at, deleted_at.
- **Player show** adds: notes, emergency_contact `{name,phone}`, preferences, profile_visibility, onboarded_at, consented_at, locale, timezone, email_verified, last_login_at, goals `[PlayerGoal]`, custom_fields.
- **Dashboard**: `{scope: gym|platform, gym_id, generated_at, widgets: {totals:{coaches, active_coaches, suspended_coaches, players, active_players, suspended_players, new_players_30d, gyms?, active_gyms?}, players_growth:{interval:"week", series:[{week_start,new_players,total_players}×12]}, recent_activity:[AuditLog×15] (needs audit.view), pending_actions:{players_without_coach:{count,items[]}, coaches_at_capacity:{count,items[]}}, alerts:[{level,code,params}]}}`. Alert codes: gym.trial_ending, gym.onboarding_incomplete, players.without_coach, players.inactive, coaches.suspended_with_players, system.failed_jobs. The SPA builds the message text from the code.
- **Import result**: `{created, failed:[{row, errors:{field:[msg]}}], skipped, skipped_rows:[{row, reason: empty|email_exists}], dry_run}`.

## Extension points
- **Dashboard widgets**: implement `App\Services\Dashboard\DashboardWidget` (`key()`, `data()`); you can also implement `AuthorizesDashboardWidget::canView(User)`. Register the widget in your module's provider with `$this->app->tag([MyWidget::class], AdminDashboardService::TAG)` (tag `dashboard.admin.widgets`). If a widget throws, its value is null and the rest of the dashboard still loads.
- **Coach stats**: `app(CoachStatsService::class)->extend('key', fn (Coach $c) => …)` (a singleton; use `afterResolving` in a provider).
- **Custom fields**: `CustomFieldService::validate($entityType, $values, $partial)`, `save($model, $values)`, `valuesFor($model)`, `definitionsFor($entityType)`. Requests and resources use the `custom_fields` key.

## Settings, scheduler, providers
- Uses the existing settings: `general.default_coach_role`, `general.default_player_role`, `general.owner_role` (when a role key is updated, the role must exist in the gym), `security.password_min_length`, `alerts.inactive_days`.
- `fitcoach:heartbeat` is scheduled every minute in `routes/console.php`. It writes the cache key `fitcoach:scheduler:heartbeat`, which System Health reads. The scheduler counts as stale after 5 minutes.
- `App\Providers\AdminModuleServiceProvider` (registered in `bootstrap/providers.php`) contains the widget tags, singletons, the `admin.platform` gate and the command registration.

## Decisions
- **Tenant-aware route binding**: the framework's `SubstituteBindings` runs before `tenant` (because of middleware priority), so global scopes would not apply. My route groups therefore use `withoutMiddleware(SubstituteBindings)` and add `App\Http\Middleware\Admin\SubstituteTenantBindings` after `tenant`. A model from another gym returns 404.
- **Platform scope**: platform gym CRUD is limited to super admins through the gate `admin.platform`. Gym owners do hold `gyms.view`/`gyms.update`, but those only apply to `/admin/my-gym`.
- **Privilege escalation**: `RoleService::assertCanGrant` returns 403 with `errors.permissions` when an actor tries to grant permissions they don't have, or platform-only permissions (`gyms.create`, `gyms.delete`, `gyms.manage_status`, `features.manage`, `system.health`). Only newly added permissions are checked, so removing permissions is always allowed. Role assignment for coaches and users is checked the same way. Locked roles cannot be renamed or deleted. Deleting a role that has users requires `reassign_to`. Every role and permission change is audited (`role.created`, `role.updated` with permissions_added/removed, `role.duplicated`, `role.deleted`, `user.roles_updated`).
- **Suspension**: suspending a coach or player also suspends the login account and revokes its tokens. Suspending a gym revokes the tokens of all its users. Deleting a coach or player soft-deletes the profile and suspends the account; restore reverses both. When a coach is deleted, their players have `coach_id` set to null in the same transaction, and the affected player ids are recorded in the audit log.
- **Invitations**: when no password is given, a random one is generated and a password-reset link is sent through Laravel's broker (`send_invite`, default true; for CSV import the default is false).
- **CSV import**: stateless `PlayerImportService`. It has a 2,000-row cap, detects `,` or `;` as the separator, strips the BOM and validates every row. It matches `coach_email`, and `experience_level`/`primary_goal` by slug or name in any locale. Tags use `|` as a separator, and custom fields go in `custom:<key>` columns. Each row is created in its own transaction. With `async=1`, `ImportPlayersJob` runs the import and caches the result for 24h. The export is streamed in chunks and protected against CSV formula injection.
- **Secrets**: settings whose keys contain secret/password/token/api_key, or that have `secret: true`, are returned masked and audited only as `[changed]`. System health returns only driver names, booleans, counts and sanitized failure summaries (no job payloads).
- **Lists**: every list is paginated (default 20, max 100), except the permission catalogue and the per-gym feature catalogue, which are small bounded system lists.
- **Seeder**: `M02AdminSeeder` adds demo custom fields to Iron House ("Favorite training time", "Preferred equipment"). It skips this in production.
