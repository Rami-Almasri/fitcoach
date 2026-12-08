<?php

namespace App\Services\Nutrition;

use App\Models\FoodItem;
use App\Models\ServingUnit;
use Illuminate\Validation\ValidationException;

/**
 * Server-side macro computation. Food nutrient values are per serving (serving_size x serving_unit).
 * Quantity interpretation:
 *  - no unit, or unit code `serving`          → quantity = number of servings
 *  - same unit as the food's serving unit      → quantity / serving_size servings
 *  - both units have grams_equivalent          → converted by weight (g, ml≈g, cup, tbsp…)
 *  - otherwise                                 → 422 (not convertible)
 */
class NutritionCalculator
{
    public function factor(FoodItem $food, float $quantity, ?ServingUnit $unit, string $field = 'serving_unit_id'): float
    {
        if ($quantity <= 0) {
            return 0.0;
        }
        if ($unit === null || $unit->code === ServingUnit::CODE_SERVING) {
            return $quantity;
        }
        $servingSize = max(0.0001, (float) $food->serving_size);
        if ($food->serving_unit_id !== null && $unit->id === $food->serving_unit_id) {
            return $quantity / $servingSize;
        }
        $foodUnit = $food->relationLoaded('servingUnit') ? $food->servingUnit : $food->servingUnit()->first();
        if ($foodUnit && $foodUnit->grams_equivalent && $unit->grams_equivalent) {
            return ($quantity * $unit->grams_equivalent) / ($servingSize * $foodUnit->grams_equivalent);
        }

        throw ValidationException::withMessages([$field => ['This unit cannot be converted for the selected food.']]);
    }

    /** @return array{calories: float, protein_g: float, carbs_g: float, fat_g: float} */
    public function macros(FoodItem $food, float $quantity, ?ServingUnit $unit, string $field = 'serving_unit_id'): array
    {
        $factor = $this->factor($food, $quantity, $unit, $field);
        $out = [];
        foreach (FoodItem::MACROS as $macro) {
            $out[$macro] = round((float) $food->{$macro} * $factor, 2);
        }

        return $out;
    }

    /** @param iterable<array|object> $rows */
    public static function sum(iterable $rows): array
    {
        $totals = array_fill_keys(FoodItem::MACROS, 0.0);
        foreach ($rows as $row) {
            foreach (FoodItem::MACROS as $macro) {
                $totals[$macro] += (float) data_get($row, $macro, 0);
            }
        }

        return array_map(fn ($v) => round($v, 2), $totals);
    }
}
