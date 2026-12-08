# Nutrition module

Routes: `backend/routes/api/v1/nutrition.php` (all `auth:sanctum` + `tenant` + `feature:nutrition`) · Migrations `2026_01_09_*` · Seeder `M09NutritionSeeder` · Tests `tests/Feature/Comms/CommsNutritionTest.php`.

## Tables
| Table | Notes |
|---|---|
| `food_categories` | shared library (gym_id NULL = platform), slug unique per scope, `name` translatable |
| `serving_units` | shared library, technical `code` (g, ml, piece, cup, tbsp, tsp, slice, scoop, serving), `name` translatable, `grams_equivalent` nullable |
| `food_items` | shared library, soft deletes. `name` translatable, brand, category_id, serving_size + serving_unit_id, nutrients **per serving**: calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg; barcode unique per (gym_id) scope |
| `nutrition_targets` | history: one row per change (unique player_id+effective_from). Active = latest effective_from ≤ date |
| `meal_plans` → `meal_plan_meals` → `meal_plan_items` | plan totals cached on the plan; each item stores computed macros (snapshot) |
| `meal_plan_assignments` | plan_id, player_id, start/end, active (at most one active per player) |
| `nutrition_logs` | player food diary; meal_slot `breakfast\|lunch\|dinner\|snack`; macros computed server-side when food_item_id is set |
| `water_logs` | player_id, log_date, amount_ml, logged_at |

## Endpoints
| Method | Path | Permission |
|---|---|---|
| GET | `/foods?search=&barcode=&filter[category_id]=` · `/foods/{id}` · `/food-categories` · `/serving-units` | any tenant user |
| CRUD | `/admin/foods` (+ `POST /admin/foods/{id}/restore`), `/admin/food-categories`, `/admin/serving-units` | `foods.manage` |
| CRUD | `/coach/meal-plans` (nested document) | `nutrition.manage` |
| POST | `/coach/meal-plans/{id}/duplicate` `{name?}` · `/coach/meal-plans/{id}/assign` `{player_ids[], start_date?, end_date?}` | `nutrition.manage` |
| GET / DELETE | `/coach/meal-plans/{id}/assignments` · `/coach/meal-plan-assignments/{id}` | `nutrition.manage` |
| GET / POST | `/coach/players/{player}/nutrition-targets` (history + `meta.current`) | `nutrition.manage` + player access |
| GET | `/coach/players/{player}/nutrition/day?date=` · `/nutrition/summary?from&to` · `/meal-plans` | `nutrition.manage` + player access |
| GET | `/player/nutrition/today?date=` | `portal.player` |
| GET/POST/PUT/DELETE | `/player/nutrition/logs` (`?date=` or `filter[log_date][from|to]`) | `portal.player` |
| POST / DELETE | `/player/nutrition/water` `{amount_ml, log_date?, logged_at?}` · `/player/nutrition/water/{id}` | `portal.player` |
| GET | `/player/meal-plans` · `/player/nutrition/summary?from&to` (max 92 days, default last 7) | `portal.player` |

Shared-library rules: gyms see platform + own rows; gym admins edit only their own rows (platform rows → 403, other gym rows → 404); super admins edit platform rows (in platform mode new rows get gym_id NULL). Search matches the JSON name in en, ar and the request locale (case-insensitive), brand, or exact barcode.

## JSON shapes
Food item:
```json
{"id":1,"name":"Chicken breast (cooked, skinless)","brand":null,"category":{"id":1,"name":"Meat, Poultry & Fish"},"category_id":1,
 "serving_size":100,"serving_unit":{"id":1,"code":"g","name":"gram","grams_equivalent":1,…},"serving_unit_id":1,
 "calories":165,"protein_g":31,"carbs_g":0,"fat_g":3.6,"fiber_g":0,"sugar_g":0,"sodium_mg":74,"barcode":null,"is_active":true,
 "scope":"platform","editable":false,"translations":{"name":{"en":"…","ar":"…"}} /* admin routes only */,"deleted_at":null}
```
Meal plan payload (POST/PUT; PUT with `meals` replaces all meals):
```json
{"name":"Lean Bulk","description":"…","goal":"muscle_gain","is_template":true,"status":"active",
 "meals":[{"name":"Lunch","time_of_day":"13:00","notes":null,
   "items":[{"food_item_id":1,"quantity":200,"serving_unit_id":1,"notes":null},{"food_item_id":26,"quantity":1.5}]}]}
```
Response: the same plus `id`, `totals {calories, protein_g, carbs_g, fat_g}`, `creator`, `editable`, and per meal `id`, `order`, `totals`; per item `id`, `food {id,name,brand,serving_size,serving_unit}`, `serving_unit`, computed `calories/protein_g/carbs_g/fat_g`.

Nutrition today:
```json
{"date":"2026-12-03",
 "targets":{"id":4,"calories":2500,"protein_g":180,"carbs_g":250,"fat_g":70,"water_ml":3000,"effective_from":"2026-12-02"},
 "consumed":{"calories":825,"protein_g":155,"carbs_g":0,"fat_g":18},
 "remaining":{"calories":1675,"protein_g":25,"carbs_g":250,"fat_g":52},
 "progress_percent":{"calories":33,"protein_g":86.1,"carbs_g":0,"fat_g":25.7},
 "meals":[{"slot":"breakfast","totals":{…},"items":[{"id":1,"log_date":"…","meal_slot":"breakfast","food_item_id":1,"name":"Chicken breast…",
   "custom_name":null,"brand":null,"quantity":200,"serving_unit_id":1,"serving_unit":{"id":1,"code":"g","name":"gram"},
   "calories":330,"protein_g":62,"carbs_g":0,"fat_g":7.2,"notes":null,"created_at":"…"}]}, …lunch, dinner, snack],
 "water":{"consumed_ml":750,"target_ml":3000,"remaining_ml":2250,"percent":25,"logs":[{"id":1,"amount_ml":500,"logged_at":"…"}]}}
```
Summary: `{from, to, series:[{date, calories, protein_g, carbs_g, fat_g, entries, water_ml, target_calories, target_protein_g, target_carbs_g, target_fat_g, target_water_ml, adherent}], averages{…} (over logged days), logged_days, adherence{tolerance_percent, days_counted, days_adherent, percent}}`.

## Computation rules (`App\Services\Nutrition\NutritionCalculator`)
- No unit or unit `serving` → quantity = number of servings.
- Same unit as the food's serving unit → `quantity / serving_size` servings.
- Both units have `grams_equivalent` → converted by weight (ml ≈ g, cup 240, tbsp 15, tsp 5).
- Otherwise → 422 on `serving_unit_id` (e.g. grams of a count-based "piece" food).
- Log with `food_item_id`: macros always computed on the server; any client macros are ignored. Without a food: `custom_name` + `calories` required, protein/carbs/fat optional.
- Remaining = target − consumed (negative = over target; null when there is no target). Water target = player target `water_ml` → setting `nutrition.default_water_target_ml`.
- Adherence: a day counts when it has a calorie target and is ≤ today. It is adherent when calories are within ±`nutrition.adherence_tolerance_percent` (default 10, new setting) of that day's target. A day with no logs is not adherent.
- "Today" uses the user's timezone, then the gym's, then UTC.

## Decisions
- Meal plans are gym-wide (templates are shared by coaches). Editing/deleting is limited to the creator or `players.view_all`. Duplicate gives the caller an editable copy.
- Assigning closes the player's previous active assignment, so each player has one active plan.
- Item macros are snapshots: later food edits do not silently change existing plans or logs.
- Controllers resolve models explicitly, not through implicit route binding, because binding runs before the `tenant` middleware.

## Seeder
Catalogue (always): 12 categories, 9 units, 108 foods (en + ar, includes Middle Eastern staples). Demo: targets for Alex's 4 players, "Lean Bulk 2800 kcal" (~2,827 kcal) assigned to Jordan and "Fat Loss 1800 kcal" (~1,819 kcal) assigned to Maya, 14 days of food + water logs for Jordan (one day skipped on purpose).
