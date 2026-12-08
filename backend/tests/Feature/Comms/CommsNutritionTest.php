<?php

namespace Tests\Feature\Comms;

use App\Models\FoodItem;
use App\Models\Gym;
use App\Models\NutritionTarget;
use App\Models\ServingUnit;
use Tests\TestCase;

class CommsNutritionTest extends TestCase
{
    private ServingUnit $grams;

    private ServingUnit $serving;

    private ServingUnit $piece;

    private FoodItem $chicken;

    protected function setUp(): void
    {
        parent::setUp();
        $this->grams = $this->platformUnit('g', 'Gram', 1);
        $this->serving = $this->platformUnit('serving', 'Serving', null);
        $this->piece = $this->platformUnit('piece', 'Piece', null);
        $this->chicken = $this->platformFood(['en' => 'Chicken breast', 'ar' => 'صدر دجاج'], 100, $this->grams, 165, 31, 0, 3.6);
    }

    private function platformUnit(string $code, string $name, ?float $grams): ServingUnit
    {
        $u = new ServingUnit(['code' => $code, 'name' => ['en' => $name], 'grams_equivalent' => $grams]);
        $u->gym_id = null;
        $u->save();

        return $u;
    }

    private function platformFood(array $name, float $size, ServingUnit $unit, float $kcal, float $p, float $c, float $f, ?Gym $gym = null): FoodItem
    {
        $food = new FoodItem([
            'name' => $name, 'serving_size' => $size, 'serving_unit_id' => $unit->id,
            'calories' => $kcal, 'protein_g' => $p, 'carbs_g' => $c, 'fat_g' => $f,
        ]);
        $food->gym_id = $gym?->id;
        $food->save();

        return $food;
    }

    public function test_food_library_shared_rules(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $otherAdmin = $this->adminOf($this->makeGym());
        $player = $this->playerOf($gym);

        $this->actingAsUser($player)->postJson('/api/v1/admin/foods', [])->assertStatus(403);
        $this->actingAsUser($admin)->postJson('/api/v1/admin/foods', ['name' => 'x'])->assertStatus(422);

        $id = $this->actingAsUser($admin)->postJson('/api/v1/admin/foods', [
            'name' => ['en' => 'House shake', 'ar' => 'مخفوق'], 'serving_size' => 1, 'serving_unit_id' => $this->serving->id,
            'calories' => 300, 'protein_g' => 30, 'carbs_g' => 30, 'fat_g' => 5, 'barcode' => '123456',
        ])->assertStatus(201)->assertJsonPath('data.scope', 'gym')->assertJsonPath('data.editable', true)
            ->assertJsonPath('data.translations.name.ar', 'مخفوق')->json('data.id');

        // barcode unique per gym
        $this->actingAsUser($admin)->postJson('/api/v1/admin/foods', [
            'name' => 'Dup', 'serving_size' => 1, 'serving_unit_id' => $this->serving->id,
            'calories' => 1, 'protein_g' => 0, 'carbs_g' => 0, 'fat_g' => 0, 'barcode' => '123456',
        ])->assertStatus(422)->assertJsonStructure(['errors' => ['barcode']]);
        // ...but another gym may reuse it
        $this->actingAsUser($otherAdmin)->postJson('/api/v1/admin/foods', [
            'name' => 'Other', 'serving_size' => 1, 'serving_unit_id' => $this->serving->id,
            'calories' => 1, 'protein_g' => 0, 'carbs_g' => 0, 'fat_g' => 0, 'barcode' => '123456',
        ])->assertStatus(201);

        // Platform rows: visible, not editable by gym admins
        $this->actingAsUser($admin)->putJson("/api/v1/admin/foods/{$this->chicken->id}", ['calories' => 1])->assertStatus(403);
        $this->actingAsUser($admin)->deleteJson("/api/v1/admin/foods/{$this->chicken->id}")->assertStatus(403);
        // Other gym's rows invisible
        $this->actingAsUser($otherAdmin)->getJson("/api/v1/admin/foods/{$id}")->assertStatus(404);
        $this->actingAsUser($otherAdmin)->putJson("/api/v1/admin/foods/{$id}", ['calories' => 1])->assertStatus(404);

        // Search in JSON name (Arabic + English), and the /foods lookup for any tenant user
        $this->actingAsUser($player)->getJson('/api/v1/foods?search=دجاج')->assertOk()->assertJsonPath('data.0.id', $this->chicken->id);
        $this->actingAsUser($player)->getJson('/api/v1/foods?search=CHICKEN')->assertJsonCount(1, 'data');
        $this->actingAsUser($player)->getJson('/api/v1/foods?barcode=123456')->assertJsonPath('data.0.id', $id);
        $this->actingAsUser($otherAdmin)->getJson('/api/v1/foods?search=house')->assertJsonCount(0, 'data');

        $this->actingAsUser($admin)->putJson("/api/v1/admin/foods/{$id}", ['name' => ['ar' => 'مخفوق البيت']])
            ->assertOk()->assertJsonPath('data.translations.name.en', 'House shake');
        $this->actingAsUser($admin)->deleteJson("/api/v1/admin/foods/{$id}")->assertOk();
        $this->assertSoftDeleted('food_items', ['id' => $id]);

        // Super admin edits platform rows
        $this->actingAsUser($this->superAdmin())->putJson("/api/v1/admin/foods/{$this->chicken->id}", ['calories' => 166])->assertOk();
    }

    public function test_categories_and_units_admin(): void
    {
        $gym = $this->makeGym();
        $admin = $this->adminOf($gym);
        $this->actingAsUser($admin)->postJson('/api/v1/admin/food-categories', ['name' => 'Protein', 'slug' => 'protein'])->assertStatus(201);
        $this->actingAsUser($admin)->postJson('/api/v1/admin/food-categories', ['name' => 'Protein', 'slug' => 'protein'])->assertStatus(422);
        $this->actingAsUser($admin)->postJson('/api/v1/admin/serving-units', ['name' => 'Bowl', 'code' => 'bowl', 'grams_equivalent' => 300])->assertStatus(201);
        $this->actingAsUser($admin)->putJson("/api/v1/admin/serving-units/{$this->grams->id}", ['name' => 'x'])->assertStatus(403);
        $this->actingAsUser($admin)->getJson('/api/v1/serving-units')->assertOk()->assertJsonPath('meta.total', 4);
    }

    public function test_meal_plan_nested_save_macros_duplicate_and_assign(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $otherCoach = $this->coachOf($gym);
        $mine = $this->playerOf($gym, $coach);
        $notMine = $this->playerOf($gym, $otherCoach);
        $rice = $this->platformFood(['en' => 'Rice'], 100, $this->grams, 130, 2.7, 28, 0.3);
        $egg = $this->platformFood(['en' => 'Egg'], 1, $this->piece, 72, 6.3, 0.4, 4.8);

        $res = $this->actingAsUser($coach)->postJson('/api/v1/coach/meal-plans', [
            'name' => 'Lean Bulk', 'goal' => 'muscle_gain',
            'meals' => [
                ['name' => 'Breakfast', 'time_of_day' => '07:30', 'items' => [
                    ['food_item_id' => $egg->id, 'quantity' => 3],                                      // 3 servings
                ]],
                ['name' => 'Lunch', 'items' => [
                    ['food_item_id' => $this->chicken->id, 'quantity' => 200, 'serving_unit_id' => $this->grams->id], // 2x
                    ['food_item_id' => $rice->id, 'quantity' => 1.5, 'serving_unit_id' => $this->serving->id],       // 1.5x
                ]],
            ],
        ])->assertStatus(201);

        $res->assertJsonPath('data.meals.0.items.0.calories', 216)
            ->assertJsonPath('data.meals.1.items.0.calories', 330)
            ->assertJsonPath('data.meals.1.items.1.calories', 195)
            ->assertJsonPath('data.meals.1.totals.calories', 525)
            ->assertJsonPath('data.totals.calories', 741)
            ->assertJsonPath('data.meals.0.time_of_day', '07:30');
        $this->assertEqualsWithDelta(18.9 + 62 + 4.05, $res->json('data.totals.protein_g'), 0.01);
        $id = $res->json('data.id');

        // Unconvertible unit → 422 and nothing saved
        $this->actingAsUser($coach)->putJson("/api/v1/coach/meal-plans/{$id}", ['meals' => [
            ['name' => 'X', 'items' => [['food_item_id' => $egg->id, 'quantity' => 100, 'serving_unit_id' => $this->grams->id]]],
        ]])->assertStatus(422);
        $this->actingAsUser($coach)->getJson("/api/v1/coach/meal-plans/{$id}")->assertJsonCount(2, 'data.meals');

        // Replace meals
        $this->actingAsUser($coach)->putJson("/api/v1/coach/meal-plans/{$id}", ['meals' => [
            ['name' => 'Only', 'items' => [['food_item_id' => $rice->id, 'quantity' => 100, 'serving_unit_id' => $this->grams->id]]],
        ]])->assertOk()->assertJsonPath('data.totals.calories', 130)->assertJsonCount(1, 'data.meals');

        // Non-creator coach can view but not edit
        $this->actingAsUser($otherCoach)->getJson("/api/v1/coach/meal-plans/{$id}")->assertOk()->assertJsonPath('data.editable', false);
        $this->actingAsUser($otherCoach)->putJson("/api/v1/coach/meal-plans/{$id}", ['name' => 'x'])->assertStatus(403);

        $copy = $this->actingAsUser($otherCoach)->postJson("/api/v1/coach/meal-plans/{$id}/duplicate")
            ->assertStatus(201)->assertJsonPath('data.totals.calories', 130)->assertJsonPath('data.editable', true)->json('data.id');
        $this->assertNotEquals($id, $copy);

        $this->actingAsUser($coach)->postJson("/api/v1/coach/meal-plans/{$id}/assign", ['player_ids' => [$notMine->player->id]])->assertStatus(422);
        $this->actingAsUser($coach)->postJson("/api/v1/coach/meal-plans/{$id}/assign", ['player_ids' => [$mine->player->id]])->assertStatus(201);
        $this->actingAsUser($otherCoach)->postJson("/api/v1/coach/meal-plans/{$copy}/assign", ['player_ids' => [$notMine->player->id]])->assertStatus(201);
        // Re-assigning closes the previous active assignment
        $this->actingAsUser($coach)->postJson("/api/v1/coach/meal-plans/{$id}/assign", ['player_ids' => [$mine->player->id]])->assertStatus(201);

        $plans = $this->actingAsUser($mine)->getJson('/api/v1/player/meal-plans')->assertOk();
        $plans->assertJsonCount(1, 'data')->assertJsonPath('data.0.plan.totals.calories', 130)
            ->assertJsonPath('data.0.plan.meals.0.items.0.food.name', 'Rice');

        // Other gym cannot see the plan
        $foreign = $this->coachOf($this->makeGym());
        $this->actingAsUser($foreign)->getJson("/api/v1/coach/meal-plans/{$id}")->assertStatus(404);
        // Players cannot manage plans
        $this->actingAsUser($mine)->getJson('/api/v1/coach/meal-plans')->assertStatus(403);
    }

    public function test_nutrition_log_computes_macros_server_side(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);

        $res = $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/logs', [
            'log_date' => now()->toDateString(), 'meal_slot' => 'lunch',
            'food_item_id' => $this->chicken->id, 'quantity' => 150, 'serving_unit_id' => $this->grams->id,
            'calories' => 1, 'protein_g' => 999, 'carbs_g' => 999, 'fat_g' => 999, // ignored
        ])->assertStatus(201);
        $res->assertJsonPath('data.calories', 247.5)->assertJsonPath('data.protein_g', 46.5)
            ->assertJsonPath('data.carbs_g', 0)->assertJsonPath('data.fat_g', 5.4)->assertJsonPath('data.name', 'Chicken breast');
        $id = $res->json('data.id');

        $this->actingAsUser($player)->putJson("/api/v1/player/nutrition/logs/{$id}", ['quantity' => 100, 'calories' => 5])
            ->assertOk()->assertJsonPath('data.calories', 165);

        // Custom entry uses client values; requires name + calories
        $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/logs', ['log_date' => now()->toDateString(), 'meal_slot' => 'snack'])
            ->assertStatus(422)->assertJsonStructure(['errors' => ['custom_name', 'calories']]);
        $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/logs', [
            'log_date' => now()->toDateString(), 'meal_slot' => 'snack', 'custom_name' => 'Homemade cake', 'calories' => 350, 'fat_g' => 15,
        ])->assertStatus(201)->assertJsonPath('data.calories', 350)->assertJsonPath('data.name', 'Homemade cake');

        $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/logs', [
            'log_date' => now()->toDateString(), 'meal_slot' => 'brunch', 'custom_name' => 'x', 'calories' => 1,
        ])->assertStatus(422);

        // Other player cannot touch the log
        $other = $this->playerOf($gym);
        $this->actingAsUser($other)->deleteJson("/api/v1/player/nutrition/logs/{$id}")->assertStatus(404);
        $this->actingAsUser($player)->deleteJson("/api/v1/player/nutrition/logs/{$id}")->assertOk();
    }

    public function test_today_summary_math_and_coach_targets(): void
    {
        $gym = $this->makeGym();
        $coach = $this->coachOf($gym);
        $player = $this->playerOf($gym, $coach);
        $playerId = $player->player->id;
        $today = now()->toDateString();

        // Coach sets targets (history kept)
        $this->actingAsUser($coach)->postJson("/api/v1/coach/players/{$playerId}/nutrition-targets", [
            'calories' => 2000, 'protein_g' => 150, 'carbs_g' => 200, 'fat_g' => 60, 'effective_from' => now()->subDays(10)->toDateString(),
        ])->assertStatus(201);
        $this->actingAsUser($coach)->postJson("/api/v1/coach/players/{$playerId}/nutrition-targets", [
            'calories' => 2500, 'protein_g' => 180, 'carbs_g' => 250, 'fat_g' => 70, 'water_ml' => 3000, 'effective_from' => now()->subDay()->toDateString(),
        ])->assertStatus(201);
        $this->actingAsUser($coach)->getJson("/api/v1/coach/players/{$playerId}/nutrition-targets")
            ->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.current.calories', 2500);
        $this->assertSame(2, NutritionTarget::withoutGymScope()->count());

        // Another coach cannot see this player
        $other = $this->coachOf($gym);
        $this->actingAsUser($other)->postJson("/api/v1/coach/players/{$playerId}/nutrition-targets", ['calories' => 1])->assertStatus(404);

        $log = fn ($date, $slot, $qty) => $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/logs', [
            'log_date' => $date, 'meal_slot' => $slot, 'food_item_id' => $this->chicken->id, 'quantity' => $qty, 'serving_unit_id' => $this->grams->id,
        ])->assertStatus(201);
        $log($today, 'breakfast', 200);  // 330 kcal, 62 p
        $log($today, 'dinner', 300);     // 495 kcal, 93 p
        $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/water', ['amount_ml' => 500])->assertStatus(201);
        $w = $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/water', ['amount_ml' => 250])->json('data.id');
        $this->actingAsUser($player)->postJson('/api/v1/player/nutrition/water', ['amount_ml' => 0])->assertStatus(422);

        $day = $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/today')->assertOk();
        $day->assertJsonPath('data.targets.calories', 2500)
            ->assertJsonPath('data.consumed.calories', 825)
            ->assertJsonPath('data.remaining.calories', 1675)
            ->assertJsonPath('data.consumed.protein_g', 155)
            ->assertJsonPath('data.remaining.protein_g', 25)
            ->assertJsonPath('data.progress_percent.calories', 33)
            ->assertJsonPath('data.water.consumed_ml', 750)
            ->assertJsonPath('data.water.target_ml', 3000)
            ->assertJsonPath('data.water.percent', 25)
            ->assertJsonPath('data.meals.0.slot', 'breakfast')
            ->assertJsonPath('data.meals.0.totals.calories', 330)
            ->assertJsonCount(1, 'data.meals.0.items')
            ->assertJsonCount(0, 'data.meals.1.items')
            ->assertJsonPath('data.meals.2.totals.calories', 495);

        $this->actingAsUser($player)->deleteJson("/api/v1/player/nutrition/water/{$w}")->assertOk();
        $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/today')->assertJsonPath('data.water.consumed_ml', 500);

        // Summary: yesterday ~2475 kcal vs target 2500 (adherent), 2 days ago 330 vs 2000 (not), today 825 vs 2500 (not)
        $log(now()->subDay()->toDateString(), 'lunch', 1500); // 2475
        $log(now()->subDays(2)->toDateString(), 'lunch', 200); // 330
        $sum = $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/summary?from='.now()->subDays(3)->toDateString().'&to='.$today)->assertOk();
        $sum->assertJsonCount(4, 'data.series')
            ->assertJsonPath('data.series.0.calories', 0)
            ->assertJsonPath('data.series.0.adherent', false)
            ->assertJsonPath('data.series.2.calories', 2475)
            ->assertJsonPath('data.series.2.target_calories', 2500)
            ->assertJsonPath('data.series.2.adherent', true)
            ->assertJsonPath('data.series.1.target_calories', 2000)
            ->assertJsonPath('data.adherence.days_counted', 4)
            ->assertJsonPath('data.adherence.days_adherent', 1)
            ->assertJsonPath('data.adherence.percent', 25)
            ->assertJsonPath('data.logged_days', 3);

        $this->actingAsUser($coach)->getJson("/api/v1/coach/players/{$playerId}/nutrition/summary")->assertOk()->assertJsonCount(7, 'data.series');
        $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/summary?from=2026-01-01&to=2026-12-31')->assertStatus(422);
    }

    public function test_water_target_falls_back_to_setting(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        settings()->set('nutrition.default_water_target_ml', 2000, $gym->id);
        $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/today')->assertOk()
            ->assertJsonPath('data.targets.calories', null)
            ->assertJsonPath('data.remaining.calories', null)
            ->assertJsonPath('data.water.target_ml', 2000);
    }

    public function test_nutrition_feature_disabled_returns_403(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        features()->setForGym($gym->id, ['nutrition' => false]);
        $this->actingAsUser($player)->getJson('/api/v1/player/nutrition/today')->assertStatus(403)->assertJsonPath('errors.feature.0', 'nutrition');
        $this->actingAsUser($player)->getJson('/api/v1/foods')->assertStatus(403);
    }
}
