<?php

namespace App\Services\Nutrition;

use App\Models\FoodItem;
use App\Models\MealPlan;
use App\Models\MealPlanAssignment;
use App\Models\MealPlanMeal;
use App\Models\Player;
use App\Models\ServingUnit;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class MealPlanService
{
    public const RELATIONS = [
        'meals.items.food.servingUnit', 'meals.items.servingUnit', 'creator:id,name',
    ];

    public function __construct(private NutritionCalculator $calculator)
    {
    }

    /**
     * Create or update a plan with nested meals/items in one transaction.
     * When `meals` is present it REPLACES the plan's meals (simple, predictable full-document save).
     */
    public function save(?MealPlan $plan, array $data, User $user): MealPlan
    {
        return DB::transaction(function () use ($plan, $data, $user) {
            $plan ??= new MealPlan(['created_by' => $user->id]);
            $plan->fill(array_intersect_key($data, array_flip(['name', 'description', 'is_template', 'goal', 'status'])));
            $plan->save();

            if (array_key_exists('meals', $data)) {
                MealPlanMeal::query()->where('meal_plan_id', $plan->id)->delete(); // items cascade
                $foods = FoodItem::query()->with('servingUnit')
                    ->whereIn('id', collect($data['meals'])->flatMap(fn ($m) => collect($m['items'] ?? [])->pluck('food_item_id'))->unique())
                    ->get()->keyBy('id');
                $units = ServingUnit::query()
                    ->whereIn('id', collect($data['meals'])->flatMap(fn ($m) => collect($m['items'] ?? [])->pluck('serving_unit_id'))->filter()->unique())
                    ->get()->keyBy('id');

                foreach (array_values($data['meals']) as $mi => $mealData) {
                    $meal = $plan->meals()->create([
                        'name' => $mealData['name'],
                        'time_of_day' => $mealData['time_of_day'] ?? null,
                        'notes' => $mealData['notes'] ?? null,
                        'order' => $mi,
                    ]);
                    foreach (array_values($mealData['items'] ?? []) as $ii => $itemData) {
                        $food = $foods->get($itemData['food_item_id']);
                        $unit = isset($itemData['serving_unit_id']) ? $units->get($itemData['serving_unit_id']) : null;
                        $macros = $this->calculator->macros($food, (float) $itemData['quantity'], $unit, "meals.{$mi}.items.{$ii}.serving_unit_id");
                        $meal->items()->create([
                            'food_item_id' => $food->id,
                            'quantity' => $itemData['quantity'],
                            'serving_unit_id' => $unit?->id,
                            'notes' => $itemData['notes'] ?? null,
                            'order' => $ii,
                        ] + $macros);
                    }
                }
            }

            $this->recalculate($plan);

            return $plan->load(self::RELATIONS);
        });
    }

    /** Recompute cached plan totals from its items. */
    public function recalculate(MealPlan $plan): void
    {
        $totals = DB::table('meal_plan_items')
            ->join('meal_plan_meals', 'meal_plan_meals.id', '=', 'meal_plan_items.meal_plan_meal_id')
            ->where('meal_plan_meals.meal_plan_id', $plan->id)
            ->selectRaw('COALESCE(SUM(meal_plan_items.calories),0) c, COALESCE(SUM(meal_plan_items.protein_g),0) p, COALESCE(SUM(meal_plan_items.carbs_g),0) cb, COALESCE(SUM(meal_plan_items.fat_g),0) f')
            ->first();

        $plan->forceFill([
            'total_calories' => round((float) $totals->c, 2),
            'total_protein_g' => round((float) $totals->p, 2),
            'total_carbs_g' => round((float) $totals->cb, 2),
            'total_fat_g' => round((float) $totals->f, 2),
        ])->save();
    }

    public function duplicate(MealPlan $plan, User $user, ?string $name = null): MealPlan
    {
        return DB::transaction(function () use ($plan, $user, $name) {
            $plan->loadMissing('meals.items');
            $copy = $plan->replicate(['created_by']);
            $copy->name = $name ?: mb_substr($plan->name.' (copy)', 0, 150);
            $copy->created_by = $user->id;
            $copy->is_template = true;
            $copy->save();
            foreach ($plan->meals as $meal) {
                $newMeal = $copy->meals()->create($meal->only(['name', 'time_of_day', 'order', 'notes']));
                foreach ($meal->items as $item) {
                    $newMeal->items()->create($item->only([
                        'food_item_id', 'quantity', 'serving_unit_id', 'notes', 'order', 'calories', 'protein_g', 'carbs_g', 'fat_g',
                    ]));
                }
            }

            return $copy->load(self::RELATIONS);
        });
    }

    /**
     * Assigns a plan to players. Each player has at most one ACTIVE plan: previous active assignments are closed.
     *
     * @param  Collection<int,Player>  $players
     * @return Collection<int,MealPlanAssignment>
     */
    public function assign(MealPlan $plan, Collection $players, string $startDate, ?string $endDate, User $user): Collection
    {
        return DB::transaction(function () use ($plan, $players, $startDate, $endDate, $user) {
            MealPlanAssignment::query()->whereIn('player_id', $players->pluck('id'))->where('active', true)
                ->update(['active' => false, 'end_date' => DB::raw('COALESCE(end_date, CURRENT_DATE)'), 'updated_at' => now()]);

            return $players->map(fn (Player $player) => MealPlanAssignment::create([
                'meal_plan_id' => $plan->id,
                'player_id' => $player->id,
                'assigned_by' => $user->id,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'active' => true,
            ]));
        });
    }
}
