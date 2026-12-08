# Admin guide

This guide is for **gym owners, managers, receptionists** and **platform super admins**. Each section describes a task step by step, with its menu path in the admin portal (`/admin`). What you see depends on your permissions and on which modules are enabled for your gym. If a menu item is missing, check [Roles & permissions](#5-roles-and-permissions) or [Feature flags](#7-feature-flags).

> Demo: sign in as `owner@ironhouse.test` / `password` (gym owner) or `admin@fitcoach.test` / `password` (super admin). This works on development installs only.

Related guides: [COACH_GUIDE.md](COACH_GUIDE.md) · [PLAYER_GUIDE.md](PLAYER_GUIDE.md) · [FEATURES.md](FEATURES.md) (status of each feature).

**Contents**
1. [Set up your gym and branding](#1-set-up-your-gym-and-branding)
2. [Onboarding checklist](#2-onboarding-checklist)
3. [Coaches](#3-coaches)
4. [Players, including import and export](#4-players)
5. [Roles and permissions](#5-roles-and-permissions)
6. [Settings](#6-settings)
7. [Feature flags](#7-feature-flags)
8. [Exercise library and body regions](#8-exercise-library-and-body-regions)
9. [Workout templates and programs](#9-workout-templates-and-programs)
10. [Memberships, plans, payments, invoices, coupons and reports](#10-memberships-and-billing)
11. [Classes](#11-classes)
12. [Website: pages, blog, FAQ and contact messages](#12-website-cms)
13. [Notification templates and announcements](#13-notifications-and-announcements)
14. [Gamification](#14-gamification)
15. [Audit logs](#15-audit-logs)
16. [System health and platform administration (super admin)](#16-platform-administration-super-admin)

---

## 1. Set up your gym and branding

**Menu:** *Gym → My gym* (needs `gyms.view` / `gyms.update`)

1. Open **My gym**.
2. Fill in the **profile**: name, description (English and Arabic), email, phone, address, city, country and website.
3. Set **localization**: timezone, currency and default language. Timezone matters, because scheduled workouts, check-in due dates and reminders all use local time.
4. Set **business hours** for each weekday, marking closed days.
5. Add **social links** (Instagram, Facebook, TikTok, WhatsApp).
6. Click **Save**.

**Menu:** *System → Branding* (needs `branding.manage`)

1. Upload the **logo**, **favicon** and **cover image**.
2. Choose a **primary**, **secondary** and **accent** colour, and the **default theme** (light or dark). The preview updates as you go.
3. Optionally set the **app name** that members see, and the **email sender name**.
4. Click **Save**. The admin, coach and player portals, the public website and every email now use your branding.

> Units (kg/lb, cm/ft-in, km/mi, l/oz) are set in *System → Settings → Localization*.

---

## 2. Onboarding checklist

**Menu:** *Gym → My gym* (the checklist card at the top)

The card tracks seven steps and shows your progress as a percentage:

| Step | Done when |
|---|---|
| Gym info | Name, email, phone, city and country are set |
| Logo | A logo is uploaded |
| Branding | A primary colour is set |
| Business hours | Hours are saved |
| Localization | Timezone and currency are confirmed |
| First coach | At least one coach exists |
| First player | At least one player exists |

Click **Continue** to jump to the next unfinished step. While the checklist is incomplete, the admin dashboard shows a *gym.onboarding_incomplete* alert.

---

## 3. Coaches

**Menu:** *Gym → Coaches*

**Add a coach**
1. Click **Create**.
2. Enter first and last name, email and phone, and optionally a photo.
3. Fill in the profile: specialization, bio (EN/AR), certifications (name, issuer, year), years of experience and hire date.
4. Set capacity: **Max clients**, and whether the coach **accepts new clients**.
5. Set **availability** (weekly time windows). Players can only book appointments inside these windows.
6. Choose **public profile** to list the coach on your website.
7. Leave the password empty to send an **invitation email**, which lets the coach set their own password.
8. Click **Save**. The coach gets your gym's default coach role (*Settings → General → Default coach role*).

**Other tasks** (open a coach, then use the action menu)
- **Edit** the profile or avatar.
- **Suspend** or **Activate**. Suspending also blocks the coach's login and signs them out everywhere.
- **Resend invite**.
- **View players** assigned to this coach.
- **Delete**. The coach's players are **unassigned and kept**. You can **Restore** the coach later from the list (filter *Trashed*).

---

## 4. Players

**Menu:** *Gym → Players*

**Add a player**
1. Click **Create**.
2. Enter name, email and phone, and optionally date of birth, gender, height, weight, start date, experience level, primary goal, tags, notes and emergency contact.
3. Pick a **coach** (needs `players.assign_coach`). The coach's capacity is checked.
4. Fill in any **custom fields** your gym defined.
5. Leave the password empty to send an invitation. Click **Save**.

**Find players:** search by name, email or phone. Filter by status, coach (or *no coach*), level, goal, gender, tags, start date, last activity or *inactive for N days*. Sort any column. The URL keeps your filters, so you can bookmark a view.

**Player profile:** click a row to open tabs for overview, personal, goals, activity (an audit timeline), notes, and the module tabs (training, measurements, photos, habits, recovery, check-ins, nutrition), plus a membership badge in the header.

**Bulk actions:** tick several rows, then choose **Activate**, **Suspend**, **Assign coach** or **Delete**.

**Import players from CSV** (needs `players.import` and `players.create`)
1. Click **Import**, then **Download template**.
2. Fill one player per row. Columns:
   - `first_name`, `last_name`, `email`, `phone`
   - `date_of_birth`, `gender`
   - `coach_email`
   - `experience_level` and `primary_goal` (slug or name, any language)
   - `tags`, separated with `|`
   - `custom:<key>` for custom fields
   The file may use `,` or `;` as the separator. The limit is 2,000 rows.
3. Upload the file. Tick **Dry run** first to validate without creating anything.
4. Review the result: created, skipped (empty or email already exists) and failed rows, with the reason for each failure.
5. Run again without dry run. Tick **Send invitations** to email each new player a set-password link.

**Export:** click **Export**. You get a CSV of the current filtered list (needs `players.export`).

---

## 5. Roles and permissions

**Menu:** *System → Roles & permissions* (needs `roles.manage`)

Your gym starts with copies of the default roles: **Gym Owner, Gym Manager, Coach, Assistant Coach, Nutritionist, Receptionist** and **Player**. [PERMISSIONS.md](PERMISSIONS.md) lists exactly what each one includes.

**Create or edit a role**
1. Click **Create**, or open an existing role. **Duplicate** is a quick way to start from a similar role.
2. Name it and describe it.
3. Tick permissions by group: portal, dashboard, gyms, users, coaches, players, library, training, progress, scheduling, communication, nutrition, billing, engagement, content and system.
   - The **portal** permissions decide which apps the user can open (admin, coach, player).
   - You can only grant permissions **you hold yourself**. Platform-only permissions are never available.
4. Click **Save**. Changes are recorded in the audit log.

**Assign roles to a user:** go to *System → Users*, open the user, and choose **Roles**. You cannot change your own roles.

**Delete a role:** if users still hold it, pick a role to **reassign** them to. **Locked** roles (Gym Owner, Coach, Player) cannot be deleted or renamed.

---

## 6. Settings

**Menu:** *System → Settings* (needs `settings.manage`)

Settings are grouped. Each group is saved separately, and **Reset** returns a key to the platform default.

| Group | Examples |
|---|---|
| General | App name, support email, **player self-registration**, default player, coach and owner roles |
| Localization | Default language, date format, first day of the week, **units** (weight, height, distance, water) |
| Security | Minimum password length, token lifetime (days) |
| Workout | Default rest (s), rest timer step and sound, player rest override, **player exercise substitution**, PR types, 1RM formula (Epley/Brzycki), progression suggestions, muscle recovery hours, secondary-muscle volume factor |
| Compliance and alerts | Compliance formula, partial weight, **inactive days**, low compliance %, membership expiring days, weight change % |
| Recovery | Readiness weights (sleep, soreness, fatigue, stress) |
| Calendar | Player booking on or off, cancel cutoff (hours), check-in lead days, missed-after days |
| Nutrition | Default water target, adherence tolerance % |
| Gamification | Points per workout, PR, check-in, habit, challenge and daily login; XP per level; leaderboard opt-in default |
| Privacy | Default progress-photo visibility, deletion retention days, anonymize workout history |
| Notifications and email | Email on or off, push on or off, check-in reminder hour, sender name |
| Payments and membership | Provider (manual or stripe), tax %, invoice prefix, manual payment instructions, grace days |
| SEO | Default title and description, OG image, Google verification, allow indexing |
| Marketplace | Platform fee %, manual payment instructions |

Secret values are masked. Leave a secret field blank to keep its current value.

---

## 7. Feature flags

Modules can be switched on or off **per gym**. Available modules: training, programs, progress, check-ins, habits, recovery, calendar, messaging, nutrition, gamification, challenges, payments, classes, marketplace, public website (cms), wearables and AI.

- **Super admin:**
  - *System → Feature flags* manages the global catalogue: names, groups and the **default** state for all gyms.
  - *Gym → Gyms → (gym) → Features* overrides the defaults for one gym.
- When a module is off, its menu items disappear, its API returns *module not enabled* (403), and members see a friendly "module not enabled" page.
- `classes`, `marketplace`, `wearables` and `ai` are **off by default**.
- If your platform uses SaaS plans, assigning a plan to a gym turns on the modules that plan includes.

---

## 8. Exercise library and body regions

**Menu:** *Training → Exercises* (needs `exercises.view` / `create` / `update` / `delete`)

The library starts with **74 platform exercises** in English and Arabic, which every gym shares. Platform exercises are read-only for gyms. **Duplicate** one to get an editable copy in your gym.

**Create an exercise**
1. Click **Create**.
2. **Basics:** name (EN/AR), slug (optional), description, difficulty, **tracking type**, mechanic, laterality, force, movement pattern, categories.
   - The tracking type decides what players log: weight × reps, reps, time, distance, distance + time, or weight + time.
3. **Muscles:** add primary, secondary and stabilizer muscles, with activation %.
4. **Equipment:** required or optional items.
5. **Coaching content:** instructions, setup, execution, breathing, common mistakes, safety notes (all EN/AR).
6. **Media:** upload images, GIFs or video, or paste a YouTube or Vimeo URL. Set the primary item and the order.
7. **Relations:** alternatives (used for player swaps), progressions and regressions, each with a reason.
8. **Status:** *Draft* (hidden from players), *Published*, or *Archived*.
9. Click **Save**.

**Anatomy and lookups**

| Menu | Purpose |
|---|---|
| *Training → Muscle groups* | Muscle hierarchy, colour, recovery hours, 3D model identifier, linked body regions |
| *Training → Body regions* | The clickable shapes of the body map (front/back, left/right, `svg_id`) and the muscles each one maps to. See [modules/body-map-svg.md](modules/body-map-svg.md). |
| *Training → Equipment* | Equipment, including whether it takes weight |
| *Training → Exercise categories*, and movement patterns at `/admin/movement-patterns` | Classification |
| *Training → Training goals*, *Experience levels*, *Measurement types* | Lookups used in player profiles and progress |
| *Training → Food database* | Foods, categories and serving units (when nutrition is enabled) |

All lists support search, drag-to-reorder, and restore of deleted items.

---

## 9. Workout templates and programs

**Menu:** *Training → Workout templates* and *Training → Programs*

These are the gym-wide libraries your coaches build from. The builders are the same ones coaches use, so see [COACH_GUIDE.md §3–4](COACH_GUIDE.md#3-workout-builder) for step-by-step instructions. Admins can create, edit, publish and archive any template or program in the gym. Coaches see gym templates plus their own work.

---

## 10. Memberships and billing

Needs the **payments** module.

### Membership plans
**Menu:** *Business → Membership plans* (`memberships.manage`)
1. Click **Create**.
2. Enter the name and description (EN/AR), **price**, **billing interval** (day, week, month or year), interval count, or a fixed duration in days, plus trial days.
3. List **features** shown on the pricing page, choose **included modules**, and set **max sessions** if relevant.
4. Choose **public** (shown on the website and in player checkout), **active**, **self-cancel allowed** and **recurring**.
5. Optional: the Stripe `provider_price_id`, needed for recurring card billing.
6. Save. Drag plans to reorder them. *Delete* archives a plan, and you can restore it.

### Assign a membership to a player
**Menu:** *Gym → Memberships → Assign* (`memberships.manage`)
1. Pick the **player** and the **plan**. Optionally enter a coupon code, a start date or a custom price.
2. Choose the payment mode:
   - **Manual (paid now):** creates a paid invoice and activates the membership immediately.
   - **Pending:** creates an open invoice. The membership activates **only when the invoice is paid**.
3. Confirm.

**Manage a membership:** open it to see its status history, invoices and payments. Then use **Change plan** (the new price applies from the next renewal), **Pause**, **Resume**, **Cancel** (now or at period end), **Renew** or **Extend** (by days). Only valid transitions are offered. Filter the list by status or plan, or by *expiring within N days*.

### Invoices and payments
**Menu:** *Business → Invoices* / *Business → Payments*
- **Create an invoice** (`invoices.manage`): add line items. The tax % comes from settings. **Finalize** assigns the next gap-free number (prefix from settings).
- **Record a payment** (`payments.record`): open an open invoice, choose **Record payment**, then pick the method, amount and date. Recording is safe to retry, so a double-click never creates two payments.
- **Void** an unpaid invoice, or mark it **uncollectible**. An invoice that has payments cannot be voided: refund the payments instead.
- **Print** an invoice from its detail page. Use the browser's *Save as PDF*.
- **Refund** (`payments.refund`): open a payment, choose **Refund**, and enter the amount (partial refunds are allowed). A refund does not cancel the membership.

### Coupons
**Menu:** *Business → Coupons* (`coupons.manage`)
Create a code (case-insensitive) with a **percent** or **fixed** amount, an optional start and expiry, a total usage limit, a per-player limit and the plans it applies to. A redemption counts only when its invoice is fully paid.

### Reports
**Menu:** *System → Reports* (`reports.view`)
Revenue by day, week or month, revenue by plan and provider, outstanding balance, and the membership report (active, new, cancelled, churn, cohort retention, MRR estimate). **Export payments CSV** needs `reports.export`.

### Online payments (Stripe)
Set *Settings → Payments → Provider* to **stripe**. Your platform operator must configure the Stripe keys and webhook (see [DEPLOYMENT.md](DEPLOYMENT.md#stripe)). If the keys are missing, the gym automatically falls back to manual payments.

---

## 11. Classes

**Menu:** *Business → Classes* (needs `classes.manage` and the **classes** module, which is off by default)

1. **Create a class**: name (EN/AR), coach, capacity, location, duration and colour.
2. **Generate sessions**: pick the weekdays, a time, a number of weeks and a start date. Sessions are created in bulk.
3. Open a session to see the **bookings** and **waitlist**. Mark players as *attended* or *no show*, or cancel a session.
4. Players book from *Classes* in their app. A full session puts players on the waitlist, and a cancellation automatically promotes the next person.

---

## 12. Website (CMS)

Needs the **cms** module and `cms.manage`. Your public site lives at the SPA root, with `?gym=<your-slug>` on a shared installation.

### Pages
**Menu:** *Content → Pages*
1. Click **Create**, then set the title (EN/AR), slug and **type** (home, page, legal or landing).
2. Add **sections** and reorder them by dragging. Each section has its own fields:

   | Section | Fields |
   |---|---|
   | Hero | Heading, subheading, buttons, background, overlay, alignment |
   | Text | Markdown body |
   | Image | Picture, alt text, caption, link |
   | Video | Uploaded file, or a YouTube or Vimeo link |
   | Call to action | Heading, text, button, style |
   | Features | Up to 12 items with icon, title and text |
   | Pricing | All public plans, or selected plans |
   | Testimonials | Name, role, quote, rating, avatar |
   | Coaches | All public coaches, or selected coaches |
   | FAQ | By category, or selected questions |
   | Gallery | Up to 30 images |
   | Stats | Up to 8 values with labels |
   | Programs | Marketplace listings |
   | Contact | Form, map, hours, social links |
3. Set **SEO** (title, description, image), and the **navigation** placement (header, footer or both, and order).
4. **Preview** with the temporary preview link, then set the status to **Published**.

Legal pages (terms, privacy, cancellation policy, membership terms, coaching disclaimer) are pre-created from templates. **Review them with your legal advisor.**

### Blog
**Menu:** *Content → Blog*: write posts in markdown, with a cover image, category, tags and SEO. Choose *Draft*, *Scheduled* (publishes automatically at the chosen time) or *Published*. Reading time is calculated for you.

### FAQ
**Menu:** *Content → FAQ*: create categories and questions (EN/AR), reorder them, and publish or unpublish.

### Contact messages and marketplace
Use the tabs at the top of the CMS pages:
- **Contact messages** (`/admin/contact-messages`): read, archive or delete enquiries from the website form. New enquiries also notify the gym owner role.
- **Marketplace** (`/admin/marketplace-moderation`, needs the marketplace module): approve or reject coach program listings and buyer reviews.

---

## 13. Notifications and announcements

### Notification templates
**Menu:** *Engagement → Notification templates* (`notifications.manage`)

Every automatic message (workout assigned, PR, check-in due, membership expiring, payment failed and so on) has a platform default for each **channel** (in-app, email, push) and each language.
1. Filter by event or channel, then open a template.
2. Click **Customize** to create your gym's own copy. Platform defaults cannot be edited directly.
3. Edit the title and body in English and Arabic. Use placeholders such as `{{player_name}}` or `{{workout_name}}`. Only the variables listed for that event are accepted, plus `{{recipient_name}}`, `{{gym_name}}` and `{{app_name}}`.
4. **Preview** with sample data, then **Save**.
5. **Reset** deletes your copy and goes back to the platform default.

You can switch email or push off for the whole gym in *Settings → Notifications*. Members manage their own preferences in their app.

### Announcements
**Menu:** *Engagement → Announcements* (`announcements.send`)
1. Click **Create**, then write a title and body.
2. Choose the **audience**: everyone, players, coaches, a role, or specific people. The recipient count is shown.
3. **Send now**, or **schedule** a date and time. Announcements go out in the background and are never sent twice.

---

## 14. Gamification

**Menu:** *Engagement → Badges & gamification* (needs `gamification.manage` and the **gamification** module). There are four tabs:

| Tab | What you do |
|---|---|
| **Badges** | Create badges with a name, icon, colour, tier, **criteria** (metric, operator, value, period) and a points reward. Metrics: workouts completed, PRs, streak days, check-ins submitted, habit logs, total points, challenge wins. Secret badges stay hidden until earned. |
| **Levels** | Define levels by minimum XP. Ten platform levels (Rookie → Legend) are included. Creating your own replaces them for your gym. |
| **Point rules** | Points and XP per event (workout, PR, check-in, habit, challenge, daily login) and an optional daily cap. Customizing creates a gym copy. |
| **Leaderboards** | The boards shown to players: metric (points, XP, workouts, PRs, streak) and period (week, month, all time) |

**Challenges:** *Engagement → Challenges* (`gamification.manage` or `challenges.manage`, **challenges** module)
1. Click **Create**. Enter a name, description, cover image, **metric** (or *custom*, for manual progress), target, dates, points reward, **visibility** (public or invite-only) and max participants.
2. For invite-only challenges, **Invite** players.
3. Follow the progress and ranking. For custom metrics, update progress by hand.
4. Challenges finalize automatically after they end (ranks and points), or click **Finalize**.

Players appear on leaderboards only if they opt in. Their names are shortened, for example "Jordan R.".

---

## 15. Audit logs

**Menu:** *System → Audit logs* (`audit.view`)

You can search and filter by action (for example `role.*`), user, record type, record id and date. Each entry shows who did what and when, with old and new values. Secrets and private coach notes are never recorded. Logins, failed logins, role and permission changes, settings changes, and creates, updates and deletes on key records are all tracked.

---

## 16. Platform administration (super admin)

| Task | Where |
|---|---|
| Create a gym with an owner and invitation | *Gym → Gyms → Create* |
| Suspend, activate, delete or restore a gym | *Gym → Gyms → (gym) → actions*. Suspension signs out all of the gym's users. |
| Per-gym modules | *Gym → Gyms → (gym) → Features* |
| Work inside a gym | Use the **gym switcher** on the admin dashboard, or "act as" on a gym's detail page. The SPA then sends `X-Gym-Id` with every request and behaves as that gym's admin. Switch back to "Platform" to leave. |
| Global feature catalogue | *System → Feature flags* |
| Role templates for new gyms | *System → Role templates*. Run `php artisan fitcoach:sync-role-templates` to push new permissions to existing gyms. |
| Platform library content | Edit exercises, muscles, foods, badges and so on **without** a gym selected, to change platform rows for everyone |
| Platform notification defaults | *Engagement → Notification templates* with no gym selected |
| **System health** | *System → System health*: database, queue (pending and failed jobs), cache, storage, scheduler heartbeat, mail, payments. Anything not "ok" needs attention. See [DEPLOYMENT.md](DEPLOYMENT.md#monitoring). |
| SaaS plans and gym subscriptions | API only for now (`/admin/platform-plans`, `/admin/gyms/{gym}/subscription`). See [API.md](API.md). |
| Integrations (Stripe keys per gym, Anthropic AI, FCM…) | API only for now (`/admin/integrations`). The menu item appears once its page ships. |
