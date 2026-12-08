# Coach guide

This guide is for **coaches, assistant coaches and nutritionists** working in the coach portal (`/coach`). Each section is a task with its menu path. What you see depends on your role's permissions and your gym's modules. As a coach you normally see **only the players assigned to you**. Owners and managers with "view all players" see everyone.

> Demo: `coach@ironhouse.test` / `password` (Alex Morgan). Jordan Reyes (`player@ironhouse.test`) is one of his players and has weeks of training history. This works on development installs only.

Related: [ADMIN_GUIDE.md](ADMIN_GUIDE.md) · [PLAYER_GUIDE.md](PLAYER_GUIDE.md) · [FEATURES.md](FEATURES.md)

**Contents**
1. [Dashboard and alerts](#1-dashboard-and-alerts)
2. [Players and private notes](#2-players-and-notes)
3. [Workout builder](#3-workout-builder)
4. [Program builder and assignment](#4-program-builder-and-assignment)
5. [Progression suggestions](#5-progression-suggestions)
6. [Check-ins](#6-check-ins)
7. [Habits](#7-habits)
8. [Calendar and appointments](#8-calendar-and-appointments)
9. [Nutrition and meal plans](#9-nutrition-and-meal-plans)
10. [Messaging and announcements](#10-messaging-and-announcements)
11. [Challenges](#11-challenges)
12. [Exercise library](#12-exercise-library)
13. [Your account](#13-your-account)

---

## 1. Dashboard and alerts

**Menu:** *Overview → Dashboard*

The dashboard summarizes your roster: active players, today's sessions, compliance, pending check-ins, recent activity and quick links. Each section loads on its own, so if one module is switched off the rest still works.

**Menu:** *Coaching → Alerts* (needs `players.view`)

Alerts tell you who needs attention:

| Alert | When it fires |
|---|---|
| **Inactive** | No activity for *N* days (gym setting, default 5) |
| **Missed workouts** | Scheduled sessions that were not done |
| **Overdue check-ins** | A check-in passed its due date |
| **Low compliance** | Below the gym threshold (default 60%) |
| **Weight change** | Body weight moved more than X% |
| **Membership expiring** | The player's membership ends soon |
| **New PRs** | Recent personal records worth celebrating |

1. Filter by type, severity (info, warning, critical) or player.
2. Click an alert to open the player.
3. Alerts are cached for 5 minutes. Use **Refresh** to recalculate.

---

## 2. Players and notes

**Menu:** *Overview → Players*

- Search and filter your players by status, goal, level, tags or last activity.
- **Add a player** (`players.create`) with **Create**. A player you create is **automatically assigned to you**.
- Open a player to see their profile tabs:

| Tab | Content |
|---|---|
| Overview | Key stats, goals, membership badge |
| Personal | Contact details, body data, emergency contact, custom fields |
| Goals | Create and track goals (target weight, body fat, an exercise target, a date) |
| Activity | Timeline of what changed and when |
| **Notes** | Private coach notes (see below) |
| Training | Programs, schedule, logs, volume and compliance |
| Measurements, Photos, Habits, Recovery, Check-ins, Nutrition | Shown when the module is on |

**Private notes** (`notes.manage`)
1. Open the player, then the **Notes** tab.
2. Write a note. **Pin** important ones to keep them at the top.
3. Notes are **never shown to the player** and never copied into audit logs. Only the author, or staff who can view all players, can edit them.

---

## 3. Workout builder

**Menu:** *Training → Workouts* (needs `workouts.view` / `create` / `update`)

**Build a workout**
1. Click **Create** and give it a name (EN/AR). Optionally add a description, goal, difficulty, estimated duration and notes.
2. Click **Add exercise**. The exercise picker lets you search and filter the library by muscle, equipment, category or difficulty.
3. For each exercise, add **sets**. The fields adapt to the exercise's **tracking type**:

   | Tracking type | Set fields |
   |---|---|
   | Weight × reps | Reps (or a min–max range), weight (or a range), %1RM, RPE, RIR, rest, tempo |
   | Reps | Reps, RPE, RIR, rest, tempo |
   | Time | Duration, RPE, rest |
   | Distance | Distance, RPE, rest |
   | Distance + time | Distance, duration, pace, RPE, rest |
   | Weight + time | Weight, duration, RPE, rest |

4. Choose a **set type** for each set: warm-up, working, to failure, drop set, AMRAP or back-off. Warm-ups never count toward PRs or volume.
5. **Group exercises:** select exercises and group them as a **superset**, **giant set**, **circuit**, **EMOM** (with an interval) or **AMRAP** (with a time cap). Set the rounds and the rest between rounds. Groups are labelled A, B, C…
6. Per exercise, add **coach instructions** and notes, override the **rest**, and decide whether the player may **swap** this exercise (*allow substitution*).
7. Click **Save**. The whole workout is saved in one go.

**Other actions** (row menu)
- **Duplicate**, **Save as template** / **Convert to workout**, **Archive** / **Restore**.
- **Assign to player** (`workouts.assign`): pick the player and the date. They see it on their Today screen and get a notification. Assigning the same workout to the same player on the same date twice does nothing the second time.

Gym-wide templates made by admins appear in your list too. You can use and duplicate them, but you edit only your own.

---

## 4. Program builder and assignment

**Menu:** *Training → Programs* (needs `programs.*` and the **programs** module)

**Build a program**
1. Click **Create**. Enter the name, description, goal, difficulty and cover image.
2. **Add phase** (for example "Accumulation"), then **Add week** inside it. Weeks are numbered across the whole program.
3. For each week, pick workouts for **days 1–7**, or mark days as **rest days**. Workouts can come from your library or templates. They are **copied into the program**, so later template edits don't affect it.
4. In the week menu:
   - **Toggle deload** marks a lighter week.
   - **Duplicate week** copies the week to build the next block quickly. It copies loads unchanged, so adjust them afterwards. (The API also supports copying a week with an automatic % load increase.)
   - **Remove week**.
5. Optionally add **progression rules**, evaluated in order:
   - **RPE cap**: hold or reduce the load if RPE was too high.
   - **Repeat on fail**
   - **Double progression**: add load when every set hits the top of the rep range.
   - **Linear**: add X kg every session.
6. **Save**, then **Publish**. Only published programs can be assigned.

**Assign a program** (`programs.assign`)
1. Open the program and click **Assign to players**.
2. Select one or more of **your players**, a **start date**, and optional notes.
3. Confirm. Every session is scheduled on the player's local calendar and the player is notified. Each player gets their **own copy** of every session, so you can tailor one player without touching anyone else.

**Manage an assignment:** open the player, then the **Training** tab.
- **Pause** (for illness or travel) and **Resume**. Future sessions shift by the number of paused days, and paused sessions are never marked missed.
- **Cancel**, or **Replace** with another program. Future sessions are cancelled.
- **Edit one session**: open the scheduled session and edit its workout. Only this player's copy changes.
- **Reschedule** a single session by changing its date. *Known issue:* the inline date picker currently fails validation (see [FEATURES.md](FEATURES.md#5-training-workouts-programs-and-logging-training-programs)).
- Review **workout logs** (sets, volume, PRs), per-exercise **history**, **volume** charts and **compliance**.

Sessions that are still not done after the player's local day ends are marked **missed** automatically (hourly).

---

## 5. Progression suggestions

When progression is enabled (*Settings → Workout → Progression*) and a program has progression rules, finishing a workout creates a **suggestion** for that exercise's next scheduled session. For example: "+2.5 kg, all sets hit 12 reps".

- Suggestions are **never applied automatically**.
- **Apply** rewrites the working-set loads of that player's next session. You can override the weight.
- **Dismiss** ignores the suggestion.

> Today these actions are available through the API (`GET /coach/progression-suggestions`, `POST …/{id}/apply`, `POST …/{id}/dismiss`). A dedicated screen in the coach portal is not yet available (see [FEATURES.md](FEATURES.md)).

---

## 6. Check-ins

**Menu:** *Coaching → Check-ins* (needs `checkins.view` / `checkins.manage` and the **check-ins** module)

**Build a check-in form**
1. Go to **Check-ins → Forms → Create**.
2. Name the form and set the **frequency** (weekly, every two weeks, monthly, once, or custom every N days) and the due weekday.
3. Add questions and drag to reorder them. Types: short text, long text, number, rating (1–5), scale (1–10), yes/no, single choice, multiple choice, date and **photo**. Mark questions as required, and set min and max values.
4. Optionally map a question to a **metric**:
   - Sleep, energy, stress, soreness and mood answers update the player's recovery log.
   - A **weight** answer records a body-weight measurement.
5. **Save**. **Duplicate** a form to make variants.

**Assign:** open the form, click **Assign**, and choose players and a start date. Check-ins are generated before each due date (*lead days*). The player gets a **reminder** at the gym's reminder hour, and the check-in becomes *overdue* after the due date and *missed* after the gym's limit.

**Review**
1. Open the **Check-ins** inbox. Filter by status (pending, submitted, reviewed, overdue, missed), player, form or date.
2. Open a submitted check-in to see the answers and photos. Photos are private links that expire.
3. Write **feedback** and click **Review**. The player is notified (`checkin.reviewed`).

---

## 7. Habits

**Menu:** *Coaching → Habits* (needs `habits.manage` and the **habits** module)

1. Click **Create**. Enter the name, icon, colour, **frequency** (daily, specific weekdays or weekly), **target** and unit, an optional metric link (water, steps or sleep), for example "Water, 3000 ml" or "Steps, 10000".
2. **Assign** it to players with an optional personal target and start and end dates.
3. Follow completion and **streaks** in the player's **Habits** tab. Streaks count scheduled days only, and not having logged today yet does not break a streak.

---

## 8. Calendar and appointments

**Menu:** *Overview → Calendar* (needs `calendar.view` and the **calendar** module)

The calendar merges your **appointments**, players' **scheduled workouts**, **check-in** due dates and **classes**, in month, week and day views.

**Create an appointment** (`appointments.manage`)
1. Click **New appointment**, or click a time slot.
2. Choose the player, appointment type, start (the end is filled from the type's duration) and location, and add notes.
3. FitCoach checks your **availability** windows (set on your coach profile) and blocks **overlaps**. If you need to book outside your hours, tick **Override availability**.
4. Save. The player is notified.

**Update the status:** open the appointment and set **Confirmed**, **Completed**, **Cancelled** (with a reason) or **No show**.

Players can also book with you from their calendar if the gym allows it. They must stay inside your availability and respect the cancellation cutoff.

---

## 9. Nutrition and meal plans

**Menu:** *Coaching → Nutrition* (needs `nutrition.manage` and the **nutrition** module)

**Build a meal plan**
1. Click **Create**. Enter the name, description, goal (for example muscle gain) and whether it is a **template**.
2. Add **meals** (breakfast, lunch…) with an optional time.
3. Add **foods** to each meal. Search the food database or scan by barcode, then set the quantity and unit. Calories and macros are calculated for you, per meal and for the whole plan.
4. **Save**. Each item's macros are stored as a snapshot, so later food edits won't silently change the plan.
5. **Duplicate** a plan to tailor it. You can edit plans you created.

**Assign a plan:** open the plan, click **Assign**, then pick players and dates. A player has **one active plan** at a time, so a new assignment replaces the old one.

**Nutrition targets:** open the player, then the **Nutrition** tab, then **Set targets**. Enter calories, protein, carbs, fat, water and an effective date. Targets keep their history.

**Follow intake:** the player's Nutrition tab shows each day's food diary by meal, water, and **adherence**. A day counts as adherent when calories are within ±10% of target (gym setting). Use the date-range summary to see trends.

---

## 10. Messaging and announcements

**Menu:** *Coaching → Messages* (needs `messages.use` and the **messaging** module)

1. Click **New conversation** and pick a player or staff member. You can message the players assigned to you and other staff. Players cannot message each other.
2. Send text and attachments (up to 5 images or PDFs, 10 MB each). Edit or delete your own messages.
3. Unread counts and **read receipts** update automatically. **Mute** a conversation to stop its notifications.
4. **Group conversations** (staff only): create a group with a title, then add or remove members.

**Menu:** *Coaching → Announcements* (`announcements.send`)
Write a title and body, choose the audience, then send now or schedule.

---

## 11. Challenges

**Menu:** `/coach/challenges` (needs `challenges.manage` and the **challenges** module)

1. Click **Create**. Enter the name, description, cover, **metric** (workouts completed, PRs, streak days, check-ins, habit logs, points, or *custom*), target, start and end dates, points reward, visibility and max participants.
2. For **invite-only** challenges, **invite your players**. You can invite only players assigned to you.
3. Follow the ranking. For *custom* metrics, update each participant's progress by hand.
4. When the challenge ends it finalizes automatically: ranks are set and points go to everyone who reached the target. You can also click **Finalize**.

You see and manage only the challenges you created.

---

## 12. Exercise library

**Menu:** *Training → Exercises* (and the *muscle explorer*)

Browse every published exercise. Filter by muscle (including sub-muscles), muscle role, equipment, category, movement pattern, difficulty or tracking type. Each exercise shows its instructions, common mistakes, safety notes, media, and the **alternatives, progressions and regressions** you can use when you program. Creating or editing exercises is done in the admin portal by staff with library permissions.

---

## 13. Your account

**Menu:** user menu → *Account settings*

| Tab | What you can do |
|---|---|
| Profile | Name, phone, avatar, timezone |
| Security | Change your password |
| Sessions | See signed-in devices and sign out of the others |
| Preferences | **Language** (English or Arabic, which switches the layout to right-to-left), **theme** (light, dark or system) |

Notification preferences (which events reach you in-app, by email or by push) are under the bell icon → **Preferences** (`/coach/settings/notifications`).
