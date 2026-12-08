# Player guide

This guide is for **gym members and coaching clients** using the player app (`/player`). It works in any browser on phone, tablet or desktop. On a phone, the bottom bar gives one-tap access to **Today, Workouts, Progress, Messages** and **Profile**. Everything else is in the menu.

Some sections only appear if your gym has switched that module on (for example nutrition, classes or challenges).

> Demo: `player@ironhouse.test` / `password` (Jordan Reyes, with weeks of training history, PRs, nutrition logs and a membership). This works on development installs only.

Related: [COACH_GUIDE.md](COACH_GUIDE.md) · [ADMIN_GUIDE.md](ADMIN_GUIDE.md)

**Contents**
1. [Getting started](#1-getting-started)
2. [Today and workout mode](#2-today-and-workout-mode)
3. [History, PRs and exercise history](#3-history-prs-and-exercise-history)
4. [Progress: measurements, photos and goals](#4-progress)
5. [Check-ins](#5-check-ins)
6. [Habits](#6-habits)
7. [Recovery](#7-recovery)
8. [Nutrition and water](#8-nutrition-and-water)
9. [Messages](#9-messages)
10. [Challenges, leaderboard and achievements](#10-challenges-leaderboard-and-achievements)
11. [Calendar, appointments and classes](#11-calendar-appointments-and-classes)
12. [Membership and payments](#12-membership-and-payments)
13. [Exercise library and muscle map](#13-exercise-library-and-muscle-map)
14. [Language, theme and account](#14-language-theme-and-account)
15. [Privacy: data export and account deletion](#15-privacy)

---

## 1. Getting started

- **Invited by your gym:** open the email, set your password, and sign in.
- **Signing up yourself:** on your gym's website click **Register** (or go to `/register?gym=<your-gym>`). Enter your name, email and password, accept the terms, and you're in. Self-registration only works if your gym allows it.
- **Forgot your password?** On the login page, click **Forgot password** and follow the email link.

You land on **Today**.

---

## 2. Today and workout mode

**Menu:** *Training → Today*

Today shows your **workout of the day**: name, number of exercises, estimated duration, target muscles and your coach's notes. You also see what's **up next**, your weekly progress, your streak and compliance. On a rest day you'll see a rest message and your next session.

**Start a workout**
1. Tap **Start workout**, or **Continue workout** if you already started.
2. You see one exercise at a time ("Exercise 2 of 6"), with its **target** (for example 3 × 8–10 @ 60 kg, RPE 8) and **last time** you did it. The first time, it says "log your baseline".
3. For each set, enter what you did (weight and reps, time or distance, depending on the exercise), optionally **RPE** or reps in reserve, then tap **Complete set**.
4. The **rest timer** starts automatically with your coach's rest time. Add or remove time in steps, or tap **Skip**. You'll hear a sound when rest is complete (if the gym enabled it).
5. Need more? Tap **Add set**.
6. Use **Next** and **Previous** to move between exercises. Exercises in a superset or circuit are grouped together.

**Swap or skip an exercise**
- **Swap exercise**: pick an alternative that trains the same muscles, for example when the machine is busy. Swaps are only possible if your coach and gym allow them, and only before you've logged sets for that exercise. You can swap back.
- **Skip exercise**: marks it skipped. The session will count as *partial*.

**Finish**
1. Tap **Finish workout**.
2. Review the summary: duration, volume, sets and reps.
3. Rate **how hard it was** (session RPE) and add notes on how it felt.
4. Tap **Save workout**.
5. If you beat a previous best, you get a **PR celebration**.

Your coach is notified, and you may earn points and badges.

> **Bad connection?** Every set is saved as you go, and retries never create duplicates. If you leave mid-workout, your progress is kept: come back from Today and tap **Continue**. **Abandon workout** keeps the logged sets but marks the session abandoned.

**Skip a whole session:** open it from your schedule and choose **Skip** (optionally with a reason). Sessions you don't do by the end of the day are marked **missed** automatically.

**Menu:** *Training → Workouts* shows your schedule and recent sessions.

---

## 3. History, PRs and exercise history

| Menu | What you see |
|---|---|
| *Training → History* | Every completed session. Open one for every set, the volume and the PRs. |
| PRs (`/player/prs`, linked from your workouts) | Your current **personal records** per exercise: heaviest weight, most reps, estimated 1RM, best volume, longest distance or duration |
| Exercise history (tap any exercise) | Your best weight, total sessions, a volume trend chart and every past session for that exercise |

PRs only count real improvements over your previous best. Your first time doing an exercise sets a baseline. Warm-up sets never count.

You can also see your **training volume** (per exercise or muscle), weekly summary, compliance and a **muscle recovery** estimate showing which muscles are fresh, recovering or fatigued. The recovery view is an estimate, not medical advice.

---

## 4. Progress

**Menu:** *Training → Progress* (tabs: Overview · Measurements · Photos · Goals)

**Measurements**
1. Tap **Add measurement**.
2. Choose a type (body weight, body fat, waist, chest, arms…), enter the value and date, and add an optional note.
3. You can enter values in kg or lb, cm or inches. They are converted for you, and displayed in your gym's units.
4. See the latest value, the change since last time and since you started, and charts over time. Logging body weight also updates your profile weight.

**Progress photos**
1. Tap **Upload photo**. Choose the pose (front, side, back or custom), the date, and optionally your weight and notes.
2. Choose who can see it: **private** (only you), **coach**, or **gym staff**. The default is set by your gym.
3. **Compare** two photos with the before/after slider.

Photos are stored privately and shown only through secure links that expire.

**Goals**
1. Tap **Add goal**. Choose a goal type, then a target (weight, body fat, an exercise target, or your own) and a target date.
2. Mark it **achieved** when you hit it. You'll get a celebration.

---

## 5. Check-ins

**Menu:** *Wellbeing → Check-ins*

Your coach may assign a regular check-in, for example a weekly questionnaire.
1. **Pending** check-ins show their due date. You get a reminder notification.
2. Open one and answer the questions: ratings, numbers, yes/no, choices, text, and **photos** if asked.
3. Tap **Submit**. Some answers (sleep, stress, energy, soreness, mood, weight) also update your recovery log or measurements automatically.
4. When your coach reviews it, you get a notification and can read their **feedback** under **History**.

Check-ins become *overdue* after the due date, and *missed* after a while.

---

## 6. Habits

**Menu:** *Wellbeing → Habits*

1. **Today** lists your habits, for example "Drink 3000 ml water" or "10,000 steps".
2. Tap a habit to log it. Enter a value (it auto-completes when you reach the target) or simply mark it done. Add a note if you like.
3. See your **streaks** and history. Only scheduled days count, so a weekday-only habit isn't broken by weekends.

You earn points for logging habits when gamification is on.

---

## 7. Recovery

**Menu:** *Wellbeing → Recovery*

1. Log today's **sleep hours** and rate **sleep quality, soreness, fatigue, stress** and **mood** (1–5).
2. See your **readiness** score and the trend over recent days. Readiness is an estimate built from your inputs and is never medical advice.
3. You can also log daily metrics such as **steps**.

---

## 8. Nutrition and water

**Menu:** *Wellbeing → Nutrition*

The **Today** view shows your calorie and macro **targets** (set by your coach), what you've eaten, what's **remaining**, and your water.

**Log food**
1. In a meal (breakfast, lunch, dinner or snack), tap **Add food**.
2. Search the food database (English or Arabic, by brand or barcode), choose the quantity and unit (grams, cups, pieces, servings…), and add it. Calories and macros are calculated for you.
3. Can't find it? Use **Custom food**: enter a name and calories, and optionally protein, carbs and fat.
4. Edit or delete entries any time. Use the date picker to log other days.

**Log water:** tap a quick amount or enter millilitres. Your progress ring fills toward your target (your coach's, or the gym default).

**Meal plan.** **Menu:** *Wellbeing → Meal plans* shows the plan your coach assigned, meal by meal, with quantities and macros.

The weekly **summary** shows averages and **adherence**: a day counts when your calories are within about ±10% of target.

---

## 9. Messages

**Menu:** *Wellbeing → Messages* (also in the bottom bar)

1. Tap **New conversation** and choose your coach. You can message your assigned coach and gym staff, but not other members.
2. Send text, photos or PDFs (up to 5 files, 10 MB each). Edit or delete your own messages.
3. You'll see when messages are read. **Mute** a conversation to stop notifications for it.

The bell icon shows your **notifications** (new workouts, PRs, check-ins due, messages, membership reminders, badges). Mark them read, or open **Preferences** to choose what reaches you in the app, by email or by push.

---

## 10. Challenges, leaderboard and achievements

**Menu:** *Community*

| Page | What you can do |
|---|---|
| **Challenges** | Browse **available** challenges (for example "30 workouts in 60 days"). **Join** them, follow your **progress** and rank under **Mine**, and see **completed** ones. Invite-only challenges appear once you're invited. You can **leave** a challenge. |
| **Leaderboard** | Rankings by points, XP, workouts, PRs or streak, for this week, this month or all time. You appear **only if you opt in**: use the privacy switch on this page. Your name is shown as "First L.". |
| **Achievements** | Your **points**, **XP** and **level** with progress to the next level, **badges** earned, locked badges with progress bars, and recent point activity |

You earn points for workouts, PRs, check-ins, habits, completed challenges and a daily visit.

---

## 11. Calendar, appointments and classes

**Menu:** *Account → Calendar*

Your calendar shows scheduled workouts, check-in due dates, appointments and booked classes.

**Book an appointment** (if your gym allows it)
1. Tap **Book**. Choose the appointment type and a time inside your coach's availability.
2. Confirm. You and your coach are notified.
3. To cancel, open the appointment and tap **Cancel**. This is only possible up to the gym's cutoff, for example 2 hours before.

**Classes.** **Menu:** *Account → Classes* (when your gym runs group classes)
1. Browse upcoming sessions, with the coach, time and spots left.
2. Tap **Book**. If the session is full you join the **waitlist**, and you're promoted automatically if someone cancels.
3. See **My bookings**, and **Cancel** a booking you no longer need.

---

## 12. Membership and payments

**Menu:** *Account → Membership*

- See your **current plan**: status, period end, days remaining, auto-renew.
- **Buy or renew:** pick a plan, optionally enter a **coupon** (you see the discount, tax and total), and tap **Checkout**.
  - If your gym takes **card payments**, you're redirected to a secure payment page and come back here afterwards.
  - Otherwise you see **payment instructions** (for example pay at the front desk). Your membership activates once the gym confirms the payment.
- **Invoices:** view or **print** any invoice. Use your browser's *Save as PDF* to keep a copy.
- **Cancel:** if your plan allows it, tap **Cancel**. Your membership stays active until the **end of the current period**.

You get reminders before your membership expires and a confirmation when a payment succeeds.

---

## 13. Exercise library and muscle map

| Menu | What you can do |
|---|---|
| *Training → Exercises* | Search exercises, filter by muscle, equipment or difficulty, and open one for step-by-step instructions, breathing cues, common mistakes, safety notes, videos and alternatives |
| *Training → Muscle map* | Tap a muscle on the front or back body map to see the exercises that train it, primary or secondary |

---

## 14. Language, theme and account

**Menu:** *Account → Profile* (Account settings)

| Tab | What you can do |
|---|---|
| **Profile** | Name, phone, photo, timezone |
| **Security** | Change your password |
| **Sessions** | See where you're signed in, and sign out of other devices |
| **Preferences** | **Language**: English or **العربية** (the whole app switches to right-to-left). **Theme**: light, dark or follow your device. |

Notification preferences are under the bell icon → **Preferences**.

---

## 15. Privacy

FitCoach supports downloading your data and deleting your account:

- **Data export:** you can request a copy of everything stored about you (profile, workouts, measurements, check-ins, nutrition, messages metadata, payments…). It is prepared in the background and offered as a download link that is valid for 24 hours.
- **Account deletion:** after you confirm with your password, your account is deactivated right away. You have a **grace period** (30 days by default) to change your mind. After that your personal data is anonymized or deleted. Some records, such as invoices and payments, are kept without personal details where the law requires it.
- **Cancel a deletion** within the grace period by confirming your email and password (`POST /privacy/cancel-deletion`), or by asking your gym.
- **Consents:** you can review and update which consents you gave (terms, privacy, health data, marketing, photos).

> These features are available through the API today (`POST /me/data-export`, `POST /me/delete-account`, `POST /privacy/cancel-deletion`, `GET/POST /me/consents`). The buttons in Account settings are not yet available in the app. Until they ship, **ask your gym** to start an export or deletion for you (see [FEATURES.md](FEATURES.md#14-privacy-and-compliance)).

Progress photos you mark **private** are visible only to you. Coach notes about you are internal to the gym's staff.
