# Permissions and roles

FitCoach authorizes on **permissions, never role names**. Roles are database records that each gym can edit. Permission *keys* are technical constants checked in code. See [TENANCY.md](TENANCY.md) for how the gym context is set, and [API.md](API.md#endpoint-index) for the permission each endpoint needs.

- [Model](#model)
- [How a request is authorized](#how-a-request-is-authorized)
- [Permission catalogue and default role templates](#permission-catalogue-and-default-role-templates)
- [Role templates](#role-templates)
- [Privilege-escalation rules](#privilege-escalation-rules)
- [Syncing role templates](#syncing-role-templates)
- [Frontend gating](#frontend-gating)
- [Adding a permission](#adding-a-permission)

---

## Model

| Concept | Implementation |
|---|---|
| Library | `spatie/laravel-permission` with **teams** enabled. The team foreign key is **`gym_id`**. |
| Permissions | `permissions` table, synced from `backend/config/fitcoach_permissions.php` by `PermissionSeeder` (80 keys in 16 groups). They are global and have no gym. |
| Roles | `roles` table with `gym_id`. `gym_id NULL` marks a **role template**. A gym row is that gym's own editable role. Extra columns: `description`, `is_locked`, `sort_order`. |
| Role assignment | `model_has_roles` includes `gym_id`. A user's roles always belong to their own gym. |
| Team resolution | `TenantContext::set($gymId)` calls `PermissionRegistrar::setPermissionsTeamId($gymId)`, so `$user->can('x')` evaluates only the roles of the current gym. |
| Portals | Portal access is a permission: `portal.admin`, `portal.coach`, `portal.player`. `User::portals()` lists the portals a user may open, and the SPA lands on the first one. |
| Super admin | `users.is_super_admin = true`. `Gate::before(fn ($user) => $user->is_super_admin ? true : null)` grants **every** ability. The platform-only screens (gyms, role templates, platform plans, subscriptions) additionally use the gate `admin.platform`. |
| Relationship rules | Policies on top of permissions. `PlayerPolicy`: a coach reaches only players assigned to them unless they hold `players.view_all`, and a player reaches only their own data. `CoachNotePolicy`: only the author, or staff with `players.view_all`, may edit a note. |
| Library ownership | `SharedLibrary::isEditableBy($user)`: gym admins edit only their gym's rows. Platform rows (gym_id NULL) are editable by super admins only. |

### Role templates cloned per gym
When a gym is created, `GymProvisioningService::cloneRoleTemplates($gym)` copies every template (name, description, lock flag and permissions) into roles owned by that gym. After that, each gym edits its roles independently in **Admin → Roles & permissions**. Template changes never affect existing gyms automatically. Use [`fitcoach:sync-role-templates`](#syncing-role-templates) for that.

Three settings decide which role new users get, and validation requires each role to exist in the gym:
- `general.default_player_role` (default `Player`), used by registration and player creation
- `general.default_coach_role` (default `Coach`)
- `general.owner_role` (default `Gym Owner`), given to the owner created during provisioning

---

## How a request is authorized

1. `auth:sanctum` identifies the user.
2. `tenant` sets the gym, which also sets the spatie team.
3. `permission:portal.coach` checks the portal (route group).
4. `permission:workouts.update` checks the action (route).
5. `feature:training` checks that the module is enabled for the gym.
6. A policy or ownership check runs in the controller. For example: is this player assigned to me? Is this my workout or a gym template? Is this library row editable by me?

| Outcome | Status |
|---|---|
| Missing permission | **403** |
| Record in another gym | **404** |
| Record in the same gym but not related to you (for example another coach's player) | **403** or **404**, depending on the module. Progress, training and messaging return 404 to avoid leaking that the record exists. |

---

## Permission catalogue and default role templates

The catalogue comes from `config/fitcoach_permissions.php`. Role templates come from `database/seeders/RoleTemplateSeeder.php`.

Column abbreviations: **Asst.** = Assistant Coach, **Nutr.** = Nutritionist, **Recep.** = Receptionist. A ✓ means the template grants the permission. Permissions marked *(platform-only)* are never grantable to gym roles. Only super admins have them, through `Gate::before`.

| Permission | Description | Owner | Manager | Coach | Asst. | Nutr. | Recep. | Player |
|---|---|---|---|---|---|---|---|---|
| **portal** | |  |  |  |  |  |  |  |
| `portal.admin` | Access the admin panel | ✓ | ✓ |  |  |  | ✓ |  |
| `portal.coach` | Access the coach portal | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |
| `portal.player` | Access the player portal | ✓ | ✓ |  |  |  |  | ✓ |
| **dashboard** | |  |  |  |  |  |  |  |
| `dashboard.admin` | View admin dashboard | ✓ | ✓ |  |  |  |  |  |
| `reports.view` | View reports | ✓ | ✓ | ✓ |  |  |  |  |
| `reports.export` | Export reports | ✓ | ✓ |  |  |  |  |  |
| **gyms** | |  |  |  |  |  |  |  |
| `gyms.view` | View gyms | ✓ | ✓ |  |  |  |  |  |
| `gyms.create` | Create gyms *(platform-only)* |  |  |  |  |  |  |  |
| `gyms.update` | Update gyms | ✓ | ✓ |  |  |  |  |  |
| `gyms.delete` | Delete gyms *(platform-only)* |  |  |  |  |  |  |  |
| `gyms.manage_status` | Suspend / activate gyms *(platform-only)* |  |  |  |  |  |  |  |
| `branding.manage` | Manage branding | ✓ | ✓ |  |  |  |  |  |
| **users** | |  |  |  |  |  |  |  |
| `users.view` | View users | ✓ | ✓ |  |  |  |  |  |
| `users.create` | Create users | ✓ | ✓ |  |  |  |  |  |
| `users.update` | Update users | ✓ | ✓ |  |  |  |  |  |
| `users.delete` | Delete users | ✓ | ✓ |  |  |  |  |  |
| `roles.manage` | Manage roles & permissions | ✓ |  |  |  |  |  |  |
| **coaches** | |  |  |  |  |  |  |  |
| `coaches.view` | View coaches | ✓ | ✓ |  |  |  | ✓ |  |
| `coaches.create` | Create coaches | ✓ | ✓ |  |  |  |  |  |
| `coaches.update` | Update coaches | ✓ | ✓ |  |  |  |  |  |
| `coaches.delete` | Delete coaches | ✓ | ✓ |  |  |  |  |  |
| **players** | |  |  |  |  |  |  |  |
| `players.view` | View assigned players | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `players.view_all` | View all players in the gym | ✓ | ✓ |  |  |  | ✓ |  |
| `players.create` | Create players | ✓ | ✓ | ✓ |  |  | ✓ |  |
| `players.update` | Update players | ✓ | ✓ | ✓ |  |  | ✓ |  |
| `players.delete` | Delete players | ✓ | ✓ |  |  |  |  |  |
| `players.assign_coach` | Assign / change coach | ✓ | ✓ |  |  |  |  |  |
| `players.import` | Import players | ✓ | ✓ |  |  |  |  |  |
| `players.export` | Export players | ✓ | ✓ |  |  |  |  |  |
| `notes.manage` | Manage private coach notes | ✓ | ✓ | ✓ |  |  |  |  |
| **library** | |  |  |  |  |  |  |  |
| `exercises.view` | View exercises | ✓ | ✓ | ✓ | ✓ |  |  | ✓ |
| `exercises.create` | Create exercises | ✓ | ✓ | ✓ |  |  |  |  |
| `exercises.update` | Update exercises | ✓ | ✓ |  |  |  |  |  |
| `exercises.delete` | Delete exercises | ✓ | ✓ |  |  |  |  |  |
| `muscles.manage` | Manage muscle groups & body regions | ✓ | ✓ |  |  |  |  |  |
| `equipment.manage` | Manage equipment | ✓ | ✓ |  |  |  |  |  |
| `categories.manage` | Manage exercise categories | ✓ | ✓ |  |  |  |  |  |
| `lookups.manage` | Manage goals, levels & measurement types | ✓ | ✓ |  |  |  |  |  |
| **training** | |  |  |  |  |  |  |  |
| `workouts.view` | View workouts | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `workouts.create` | Create workouts | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `workouts.update` | Update workouts | ✓ | ✓ | ✓ |  |  |  |  |
| `workouts.delete` | Delete workouts | ✓ | ✓ | ✓ |  |  |  |  |
| `workouts.assign` | Assign workouts | ✓ | ✓ | ✓ |  |  |  |  |
| `programs.view` | View programs | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `programs.create` | Create programs | ✓ | ✓ | ✓ |  |  |  |  |
| `programs.update` | Update programs | ✓ | ✓ | ✓ |  |  |  |  |
| `programs.delete` | Delete programs | ✓ | ✓ | ✓ |  |  |  |  |
| `programs.assign` | Assign programs | ✓ | ✓ | ✓ |  |  |  |  |
| `training.log` | Log own workouts |  |  |  |  |  |  | ✓ |
| **progress** | |  |  |  |  |  |  |  |
| `progress.view` | View player progress | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |
| `progress.manage` | Record progress for players | ✓ | ✓ | ✓ |  |  |  |  |
| `photos.view` | View progress photos | ✓ | ✓ | ✓ |  |  |  |  |
| `checkins.view` | View check-ins | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |
| `checkins.manage` | Manage check-in forms | ✓ | ✓ | ✓ |  |  |  |  |
| `habits.manage` | Manage habits | ✓ | ✓ | ✓ |  |  |  |  |
| **scheduling** | |  |  |  |  |  |  |  |
| `calendar.view` | View calendar | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `appointments.manage` | Manage appointments | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |
| `classes.manage` | Manage gym classes | ✓ | ✓ |  |  |  | ✓ |  |
| **communication** | |  |  |  |  |  |  |  |
| `messages.use` | Use messaging | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |
| `notifications.manage` | Manage notification templates | ✓ | ✓ |  |  |  |  |  |
| `announcements.send` | Send announcements | ✓ | ✓ |  |  |  |  |  |
| **nutrition** | |  |  |  |  |  |  |  |
| `nutrition.manage` | Manage nutrition plans | ✓ | ✓ | ✓ |  | ✓ |  |  |
| `foods.manage` | Manage food database | ✓ | ✓ |  |  | ✓ |  |  |
| **billing** | |  |  |  |  |  |  |  |
| `memberships.view` | View memberships | ✓ | ✓ | ✓ |  |  | ✓ |  |
| `memberships.manage` | Manage memberships & plans | ✓ | ✓ |  |  |  | ✓ |  |
| `payments.view` | View payments | ✓ | ✓ |  |  |  | ✓ |  |
| `payments.refund` | Refund payments | ✓ |  |  |  |  |  |  |
| `coupons.manage` | Manage coupons | ✓ | ✓ |  |  |  |  |  |
| `payments.record` | Record manual payments | ✓ | ✓ |  |  |  | ✓ |  |
| `invoices.manage` | Create / edit / void invoices | ✓ | ✓ |  |  |  | ✓ |  |
| **engagement** | |  |  |  |  |  |  |  |
| `gamification.manage` | Manage gamification | ✓ | ✓ |  |  |  |  |  |
| `challenges.manage` | Manage challenges | ✓ | ✓ | ✓ |  |  |  |  |
| **content** | |  |  |  |  |  |  |  |
| `cms.manage` | Manage pages, blog & FAQ | ✓ | ✓ |  |  |  |  |  |
| `media.manage` | Manage media library | ✓ | ✓ |  |  |  |  |  |
| **system** | |  |  |  |  |  |  |  |
| `settings.manage` | Manage settings | ✓ |  |  |  |  |  |  |
| `features.manage` | Manage feature flags *(platform-only)* |  |  |  |  |  |  |  |
| `custom_fields.manage` | Manage custom fields | ✓ | ✓ |  |  |  |  |  |
| `integrations.manage` | Manage integrations | ✓ |  |  |  |  |  |  |
| `audit.view` | View audit logs | ✓ | ✓ |  |  |  |  |  |
| `system.health` | View system health *(platform-only)* |  |  |  |  |  |  |  |


---

## Role templates

| Template | Locked | Description | Composition |
|---|---|---|---|
| **Gym Owner** | yes | Full control of the gym | Every permission **except** the 5 platform-only keys and `training.log` (74 keys) |
| **Gym Manager** | no | Runs day-to-day operations | Owner **minus** `roles.manage`, `settings.manage`, `integrations.manage` and `payments.refund` (70 keys) |
| **Coach** | yes | Coaches assigned players | Coach portal, assigned players (create and update), notes, exercises (view and create), workouts and programs (full), progress, photos, check-ins, habits, calendar and appointments, messaging, nutrition plans, challenges, membership view, reports view (30 keys) |
| **Assistant Coach** | no | Supports coaches with limited editing rights | Coach portal, view players, exercises, workouts (view and create), programs, progress and check-ins, calendar, messaging (10 keys) |
| **Nutritionist** | no | Manages nutrition plans | Coach portal, view players, progress and check-ins, nutrition plans **and** the food database, messaging, calendar and appointments (9 keys) |
| **Receptionist** | no | Front desk: members, bookings, payments | Admin portal, every player in the gym (view, create, update), coaches view, memberships (view and manage), payments (view and record), invoices, calendar, appointments, classes (14 keys) |
| **Player** | yes | Gym member or coaching client | `portal.player`, `training.log`, `exercises.view`, `messages.use` |

Notes:
- **Locked** roles (Gym Owner, Coach, Player) cannot be renamed or deleted, but their permissions can still be edited.
- Deleting a role that still has users requires `reassign_to` (another role id).
- Because Owner and Manager are built as "everything except…", they include `portal.player` but not `training.log`. A user with only those roles can open the player portal shell, but the training pages, which need `training.log`, stay hidden.
- Dashboard data in the player portal also needs a player profile. Give staff the **Player** role, or a player profile, only if they really train at the gym.

---

## Privilege-escalation rules

These are enforced in `App\Services\Admin\RoleService`:

1. **You can only grant what you have.** When you create or update a role, every *newly added* permission must be one you hold yourself (`assertCanGrant`). Otherwise the response is **403** with `errors.permissions: [...]` listing the offending keys. Removing permissions is always allowed.
2. **Platform-only permissions are never grantable** to gym roles: `gyms.create`, `gyms.delete`, `gyms.manage_status`, `features.manage`, `system.health`.
3. **Role assignment follows the same rule.** `assertCanAssignRole` lets you assign a role to a user or coach only if you could grant all of that role's permissions yourself (`PUT /admin/users/{user}/roles`, which needs `roles.manage` + `users.update`).
4. **You cannot change your own roles** through `PUT /admin/users/{user}/roles`.
5. **Locked roles** cannot be renamed or deleted.
6. **Super admins bypass** these checks.
7. **Everything is audited**: `role.created`, `role.updated` (with `permissions_added` / `permissions_removed`), `role.duplicated`, `role.deleted`, `user.roles_updated`.

`GET /admin/permissions` returns the grouped catalogue with `platform_only` and `grantable` flags for the current actor, so the role editor only enables what you can grant.

---

## Syncing role templates

New permission keys reach the **templates** through `RoleTemplateSeeder`. Gyms that already exist keep their cloned roles. To give them the new keys:

```bash
php artisan db:seed --class=PermissionSeeder       # register new keys
php artisan db:seed --class=RoleTemplateSeeder     # update templates
php artisan fitcoach:sync-role-templates           # add new template permissions to every gym's matching roles
php artisan fitcoach:sync-role-templates --gym=12  # one gym only
php artisan fitcoach:sync-role-templates --create-missing   # also create template roles a gym doesn't have yet
```

The command is **additive only**:
- It matches gym roles to templates **by name**.
- It adds a template permission only if that permission was **created after the gym role was created**. A permission that an admin deliberately removed from a gym role is never re-added.
- It never revokes anything.

---

## Frontend gating

The SPA reads `permissions`, `features` and `portals` from `GET /auth/me`:

```jsx
import { useCan, useFeature } from '../app/AuthProvider'

const canCreate = useCan('players.create')                  // boolean
const canEither = useCan(['players.view', 'players.view_all']) // ANY match
const canAll    = useCan(['payments.view', 'payments.refund'], { all: true })
const nutrition = useFeature('nutrition')
```

- **Route entries** declare `permission` (a string, or an array where any match passes) and `feature`. Guards render the 403 page or a "module not enabled" page. The same declarations hide nav items.
- **Nav items** show only when their route is registered *and* their permission and feature pass.
- **Action buttons** are hidden with `useCan(...)`.
- **Never** check `role === 'coach'`. The backend enforces everything again, and UI gating is for UX only.

---

## Adding a permission

1. Add the key and its description to the right group in `config/fitcoach_permissions.php`.
2. Protect the route with `->middleware('permission:your.key')`, and add a policy check if a relationship is involved.
3. Grant it to the relevant templates in `RoleTemplateSeeder`. Owner and Manager get it automatically unless it is excluded.
4. Seed the change and sync existing gyms (see above).
5. Gate the UI with `permission: 'your.key'` on the route entry or `useCan('your.key')`.
6. Regenerate the API spec with `php artisan fitcoach:openapi` (it records `x-permissions`).
