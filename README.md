# FitCoach

**▶ [Live demo](https://portfolio-romeoo.vercel.app/demos/fitcoach/)** — pick Gym owner, Coach or Athlete on the sign-in screen. The demo is the real frontend running on a static host and answering requests from data recorded against the seeded backend, so nothing you change is saved.

![FitCoach player dashboard](docs/screenshots/player-dashboard.png)

**A multi-tenant platform for fitness coaching and gym management.** Gyms, personal-training studios and online coaches run their whole business from one app: programming, workout logging, progress tracking, check-ins, nutrition, messaging, memberships and payments, gamification, and a public website. Each gym gets its own branded space.

FitCoach is a **Laravel 12 REST API** with a **React 18 single-page app**. It has three portals (Admin, Coach, Player) and a public website. The UI is fully bilingual (English and Arabic, including RTL), and every gym can be rebranded.

> Who it is for:
> - **Gym owners and managers** who need memberships, billing, staff, roles and a website in one place.
> - **Coaches** who build programs, follow their clients' training and nutrition, and keep in touch with them.
> - **Players (members and clients)** who want a quick, mobile-friendly app to log workouts, follow their plan and see their progress.
> - **Platform operators (super admins)** who host many gyms on one installation.

---

## Screenshots

Screenshots live in [`docs/screenshots/`](docs/screenshots/). More will be added there.

| Coach dashboard | Workout builder | Program builder |
|---|---|---|
| ![Coach dashboard](docs/screenshots/coach-dashboard.png) | ![Workout builder](docs/screenshots/coach-workout-builder.png) | ![Program](docs/screenshots/coach-program.png) |

| Player dashboard | Workouts | Progress | Achievements |
|---|---|---|---|
| ![Player dashboard](docs/screenshots/player-dashboard.png) | ![Workouts](docs/screenshots/player-workouts.png) | ![Progress](docs/screenshots/player-progress.png) | ![Achievements](docs/screenshots/player-achievements.png) |

| Mobile: workout mode | Mobile: muscle map | Mobile: nutrition |
|---|---|---|
| ![Workout mode](docs/screenshots/mobile-workout-mode.png) | ![Muscle map](docs/screenshots/mobile-muscle-map.png) | ![Nutrition](docs/screenshots/mobile-nutrition.png) |

---

## Feature highlights

The full inventory, with its implementation status, is in [docs/FEATURES.md](docs/FEATURES.md).

### Admin portal (`/admin`)
- **Gym setup:** profile, logo, favicon, cover, branding colours and theme, business hours, localization (timezone, currency, units), and an onboarding checklist.
- **People:** coaches (capacity, availability, certifications) and players (CSV import and export, bulk actions, coach assignment, custom fields, invitations).
- **Roles and permissions:** per-gym roles cloned from templates, about 80 granular permissions, and protection against privilege escalation.
- **Configuration:** typed settings, per-gym feature flags (17 modules), custom fields, audit logs, and system health for super admins.
- **Library:** exercises with anatomy (36 muscles, a 50-region body map, 74 seeded exercises with English and Arabic coaching cues), equipment, categories, movement patterns, goals, levels, measurement types and foods.
- **Business:** membership plans, memberships (a full state machine), invoices with gap-free numbering, manual and Stripe payments, refunds, coupons, and revenue and membership reports with CSV export.
- **Content:** a CMS page builder (14 section types), blog, FAQ, a contact inbox, marketplace moderation, and SEO (sitemap, robots, JSON-LD).
- **Engagement:** notification templates per event, channel and locale; announcements; and gamification (point rules, levels, badges, leaderboards, challenges).

### Coach portal (`/coach`)
- A dashboard with **alerts**: inactive players, missed workouts, overdue check-ins, low compliance, weight change, expiring memberships and new PRs.
- Players, with private coach notes and profile tabs for training, measurements, photos, habits, recovery, check-ins and nutrition.
- A **workout builder**: supersets, giant sets, circuits, EMOM and AMRAP, set types, and fields that adapt to the exercise's tracking type.
- A **program builder**: phases, weeks, days, duplicate weeks, deloads, and progression rules. Assignment snapshots the program for each player. Assignments can be paused, resumed, cancelled or replaced.
- Check-in forms and review, habits, a calendar and appointments, meal plans and nutrition targets, messaging, announcements and challenges. Automatic progression suggestions are available through the API.

### Player portal (`/player`)
- **Today** and a **workout mode**: rest timer, set logging, exercise swaps, skips, then finish with session RPE and a PR celebration.
- History, personal records, per-exercise history, volume and compliance stats, and a muscle recovery estimate.
- Progress: measurements, progress photos with before/after comparison, and goals. Also check-ins, habits, a recovery log and readiness, nutrition diary and water, and meal plans.
- Messages, challenges, leaderboard and achievements, a calendar with appointments and class bookings, and a membership page with checkout and invoices.
- Language (EN/AR) and theme (light, dark or system) preferences, and active session management. Data export and account deletion are available through the API, with no in-app screen yet.

### Public website (`/`)
- A branded home page and CMS pages, the coach directory and profiles, the program marketplace, the blog, the FAQ and a contact form.
- A public exercise library and an interactive muscle explorer.
- Registration into a gym (`?gym=<slug>`).

---

## Tech stack

| Layer | Technology |
|---|---|
| API | PHP 8.2+, Laravel 12, Sanctum bearer tokens, spatie/laravel-permission (teams), spatie/laravel-translatable |
| Database | MySQL 8 / MariaDB 10.4+ (a single database, tenant column `gym_id`) |
| Queue, cache, scheduler | Laravel queue (database driver by default, Redis optional), Laravel scheduler |
| SPA | React 18, Vite, MUI 6, React Router 6 (data router), TanStack Query 5, react-hook-form, i18next (EN/AR + RTL), recharts, dnd-kit |
| Integrations | Stripe (Checkout and webhooks; needs keys), Anthropic (AI drafts; API only), FCM push (skeleton), and a registry and contracts for WhatsApp, Google Calendar, wearables, OpenAI and SMTP providers. See [FEATURES.md](docs/FEATURES.md#13-integrations-and-ai-ai-wearables). |
| API docs | Generated OpenAPI 3.1 (`docs/openapi.json`) with Swagger UI |

---

## Architecture at a glance

```
 Browser (React SPA, Vite build)                       Stripe / providers
        │  Authorization: Bearer <token>                      │ webhooks
        │  Accept-Language: en|ar   X-Gym-Id (super admin)    ▼
        ▼
 ┌──────────────── Laravel API  /api/v1 ───────────────────────────────┐
 │ locale → auth:sanctum → tenant → bindings → permission → feature    │
 │   → Controller (thin) → FormRequest → Service → Resource (envelope) │
 │ Events (after commit) → Listeners → NotificationService → in-app /  │
 │   mail / push (queued)                                              │
 └───────────┬───────────────────────────┬──────────────────────────────┘
             ▼                           ▼
     MySQL / MariaDB (gym_id)     Queue worker + scheduler (cron)
```

- **Multi-tenancy:** one database. Tenant-owned rows carry `gym_id`, and global scopes fail closed. Shared library content uses `gym_id NULL` for platform rows. See [docs/TENANCY.md](docs/TENANCY.md).
- **Authorization:** permissions only, never role-name checks. Portals are permissions too (`portal.admin`, `portal.coach`, `portal.player`). See [docs/PERMISSIONS.md](docs/PERMISSIONS.md).
- **No hardcoded business data:** exercises, plans, roles, templates, notification text and branding all live in the database. They are seeded once and edited in the admin portal.

The full picture is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Quick start (local development)

### Requirements
- PHP **8.2+** with the extensions `pdo_mysql`, `mbstring`, `openssl`, `json`, `fileinfo` and `gd` (for thumbnails), plus `zip` (optional, used to zip data exports)
- Composer 2
- Node **20+** and npm
- MySQL **8** or MariaDB **10.4+**

### 1. Clone
```bash
git clone <your-repo-url> fitcoach
cd fitcoach
```

### 2. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
```

Edit `backend/.env`. The example file ships with SQLite, so switch it to MySQL:
```dotenv
APP_NAME=FitCoach
APP_URL=http://127.0.0.1:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=fitcoach
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=database
MAIL_MAILER=log
```

Create the database, then migrate and seed it:
```bash
mysql -u root -e "CREATE DATABASE fitcoach CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
php artisan migrate --seed
php artisan storage:link
php artisan serve            # → http://127.0.0.1:8000  (API at /api/v1)
```

### 3. Frontend (`frontend/`)
```bash
cd ../frontend
cp .env.example .env         # VITE_API_URL=http://127.0.0.1:8000/api/v1
npm install
npm run dev                  # → http://127.0.0.1:5173
```
`VITE_GYM_SLUG` (optional) sets which gym's branding guests see. Adding `?gym=<slug>` to any URL overrides it, for example `?gym=iron-house`.

### 4. Background processes (each in its own terminal)
```bash
cd backend
php artisan queue:work       # mail, push, announcements, imports, webhooks, badges, AI drafts, exports
php artisan schedule:work    # missed workouts, check-ins, memberships, challenges, announcements, privacy
```

---

## Demo accounts

`php artisan migrate --seed` creates demo tenants **only outside production** (`APP_ENV` other than `production`). In production the seeders create catalogue data only: permissions, role templates, features, the exercise library, foods, levels, badges and notification templates. **The demo data is for development only.**

Every demo account uses the password **`password`**.

| Email | Role | Gym |
|---|---|---|
| `admin@fitcoach.test` | Platform super admin (all gyms; pick one with `X-Gym-Id`) | — |
| `owner@ironhouse.test` | Gym Owner (Sara Haddad) | Iron House Fitness (`iron-house`) |
| `coach@ironhouse.test` | Coach (Alex Morgan) | Iron House Fitness |
| `player@ironhouse.test` | Player (Jordan Reyes, coached by Alex, with program history, PRs, nutrition logs and a membership) | Iron House Fitness |
| `owner@pulse.test` | Gym Owner | Pulse Athletics (`pulse-athletics`) |
| `coach@pulse.test` | Coach | Pulse Athletics |
| `player@pulse.test` | Player | Pulse Athletics |

Use Pulse Athletics to check **tenant isolation**: nothing from Iron House should ever be visible to it. Iron House also has a second coach (`layla@ironhouse.test`) and more players (`maya@`, `ethan@`, `noor@`, `liam@`, `hana@`, `karim@`, `sofia@` at `ironhouse.test`). The optional `classes` and `marketplace` modules are switched on for Iron House.

---

## Testing

```bash
cd backend
# full suite (MySQL test DB `fitcoach_test`; see phpunit.xml)
php artisan test

# one module, with its own database so it can run in parallel
DB_DATABASE=fitcoach_test_training php artisan test --filter=Training
```

About 218 feature tests cover authentication, tenant isolation, permissions, CRUD and validation, the workout flow, PR detection, billing idempotency, webhooks, and more. On the frontend, `npm run build` and `npm run lint` (oxlint) must pass. See [docs/TESTING.md](docs/TESTING.md).

---

## Documentation

| Document | What it covers |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, request lifecycle, services, events, notifications, settings, caching, queues, frontend architecture, extension points, design decisions |
| [docs/DATABASE.md](docs/DATABASE.md) | Every table by module, tenancy columns, translatable columns, constraints, ER diagram |
| [docs/API.md](docs/API.md) | Conventions, error envelope, pagination and filters, the full endpoint index, webhooks, OpenAPI |
| [docs/PERMISSIONS.md](docs/PERMISSIONS.md) | Permission model, the full permission table, role templates, escalation rules |
| [docs/TENANCY.md](docs/TENANCY.md) | The `gym_id` model, scopes, middleware order, super admin context, pitfalls |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Production setup, Nginx, supervisor, cron, backups, monitoring, checklist |
| [docs/TESTING.md](docs/TESTING.md) | Test layout, helpers, running per module, coverage, frontend checks |
| [docs/FEATURES.md](docs/FEATURES.md) | Feature inventory and implementation status |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) | How-to guide for gym owners and admins |
| [docs/COACH_GUIDE.md](docs/COACH_GUIDE.md) | How-to guide for coaches |
| [docs/PLAYER_GUIDE.md](docs/PLAYER_GUIDE.md) | How-to guide for players |
| [docs/CONVENTIONS.md](docs/CONVENTIONS.md) | Engineering conventions (read before you write code) |
| [docs/modules/](docs/modules/) | Per-module technical notes (admin, exercises, training, progress, communication, nutrition, billing, gamification, CMS, integrations, privacy, body map) |
| [frontend/README.md](frontend/README.md) · [frontend/src/components/README.md](frontend/src/components/README.md) | SPA structure and the design system and feature-module guide |
| [docs/openapi.json](docs/openapi.json) | Generated OpenAPI 3.1 spec (Swagger UI at `/api-docs.html`) |

---

## Production checklist (summary)

Full details are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#production-checklist).

- [ ] `APP_ENV=production`, `APP_DEBUG=false`, a unique `APP_KEY`, and HTTPS everywhere (`APP_URL` and `FRONTEND_URL` both `https://…`)
- [ ] Run `php artisan migrate --force` and `php artisan db:seed --force`. In production the seeder skips all demo tenants and accounts.
- [ ] Create the first super admin by hand (see the deployment guide). Never ship the demo accounts.
- [ ] A queue worker under supervisor, and the cron entry `* * * * * php artisan schedule:run`
- [ ] Real mail (`MAIL_*`), and `STRIPE_SECRET` plus `STRIPE_WEBHOOK_SECRET` if you use Stripe
- [ ] Restrict CORS to your SPA origin, keep the rate limits in place, and run `config:cache`, `route:cache` and `view:cache`
- [ ] `php artisan storage:link`, writable `storage/` and `bootstrap/cache/`, and backups of both the database and `storage/app`
- [ ] The SPA built with the production `VITE_API_URL` and served with an SPA fallback to `index.html`
