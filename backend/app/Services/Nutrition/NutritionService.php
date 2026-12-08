<?php

namespace App\Services\Nutrition;

use App\Models\FoodItem;
use App\Models\NutritionLog;
use App\Models\NutritionTarget;
use App\Models\Player;
use App\Models\ServingUnit;
use App\Models\User;
use App\Models\WaterLog;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;

class NutritionService
{
    public function __construct(private NutritionCalculator $calculator)
    {
    }

    /** Today's date in the user's timezone (falls back to the gym's, then UTC). */
    public static function today(User $user): string
    {
        $tz = $user->timezone ?: (tenant()->gym()?->timezone ?: 'UTC');
        try {
            return CarbonImmutable::now($tz)->toDateString();
        } catch (\Throwable) {
            return CarbonImmutable::now('UTC')->toDateString();
        }
    }

    /**
     * Builds the attributes of a nutrition log. With food_item_id, macros are ALWAYS computed server-side
     * (client-sent macros are ignored); without it, custom_name + client macros are used.
     */
    public function logAttributes(array $data, ?NutritionLog $existing = null): array
    {
        $attrs = array_intersect_key($data, array_flip(['log_date', 'meal_slot', 'food_item_id', 'custom_name', 'quantity', 'serving_unit_id', 'notes']));
        $foodId = array_key_exists('food_item_id', $data) ? $data['food_item_id'] : $existing?->food_item_id;
        $quantity = (float) ($data['quantity'] ?? $existing?->quantity ?? 1);
        $unitId = array_key_exists('serving_unit_id', $data) ? $data['serving_unit_id'] : $existing?->serving_unit_id;
        $attrs['quantity'] = $quantity;

        if ($foodId) {
            $food = FoodItem::query()->with('servingUnit')->findOrFail($foodId);
            $unit = $unitId ? ServingUnit::query()->findOrFail($unitId) : null;
            $attrs['custom_name'] = null;
            $attrs = array_merge($attrs, $this->calculator->macros($food, $quantity, $unit));
        } else {
            foreach (FoodItem::MACROS as $macro) {
                if (array_key_exists($macro, $data)) {
                    $attrs[$macro] = round((float) ($data[$macro] ?? 0), 2);
                }
            }
        }

        return $attrs;
    }

    public function targetPayload(?NutritionTarget $target, int $waterDefault): array
    {
        return [
            'id' => $target?->id,
            'calories' => $target?->calories,
            'protein_g' => $target?->protein_g,
            'carbs_g' => $target?->carbs_g,
            'fat_g' => $target?->fat_g,
            'water_ml' => $target?->water_ml ?? $waterDefault,
            'effective_from' => $target?->effective_from?->toDateString(),
        ];
    }

    /** Daily dashboard: targets, consumed, remaining, meals grouped by slot, water progress. */
    public function day(Player $player, string $date): array
    {
        $target = NutritionTarget::activeFor($player->id, $date);
        $waterDefault = (int) settings()->get('nutrition.default_water_target_ml', 2500);
        $targets = $this->targetPayload($target, $waterDefault);

        $logs = NutritionLog::query()->where('player_id', $player->id)->whereDate('log_date', $date)
            ->with(['food.servingUnit', 'servingUnit'])->orderBy('id')->get();
        $consumed = NutritionCalculator::sum($logs);

        $remaining = [];
        $progress = [];
        foreach (FoodItem::MACROS as $macro) {
            $t = $targets[$macro];
            $remaining[$macro] = $t === null ? null : round((float) $t - $consumed[$macro], 2);
            $progress[$macro] = $t ? round($consumed[$macro] / (float) $t * 100, 1) : null;
        }

        $slots = array_values(array_unique(array_merge(NutritionLog::SLOTS, $logs->pluck('meal_slot')->all())));
        $meals = collect($slots)->map(fn ($slot) => [
            'slot' => $slot,
            'totals' => NutritionCalculator::sum($logs->where('meal_slot', $slot)),
            'items' => $logs->where('meal_slot', $slot)->values(),
        ])->all();

        $water = WaterLog::query()->where('player_id', $player->id)->whereDate('log_date', $date)->orderBy('logged_at')->orderBy('id')->get();
        $waterConsumed = (int) $water->sum('amount_ml');
        $waterTarget = (int) $targets['water_ml'];

        return [
            'date' => $date,
            'targets' => $targets,
            'consumed' => $consumed,
            'remaining' => $remaining,
            'progress_percent' => $progress,
            'meals' => $meals,
            'water' => [
                'consumed_ml' => $waterConsumed,
                'target_ml' => $waterTarget,
                'remaining_ml' => max(0, $waterTarget - $waterConsumed),
                'percent' => $waterTarget > 0 ? round($waterConsumed / $waterTarget * 100, 1) : null,
                'logs' => $water->map(fn (WaterLog $w) => [
                    'id' => $w->id, 'amount_ml' => $w->amount_ml, 'logged_at' => $w->logged_at?->toIso8601String(),
                ])->values()->all(),
            ],
        ];
    }

    /**
     * Daily series for charts + adherence. A day is "adherent" when calories logged are within
     * ±nutrition.adherence_tolerance_percent of that day's calorie target. Only days up to $today with a
     * calorie target count towards adherence.
     */
    public function summary(Player $player, string $from, string $to, string $today): array
    {
        $tolerance = (float) settings()->get('nutrition.adherence_tolerance_percent', 10) / 100;
        $waterDefault = (int) settings()->get('nutrition.default_water_target_ml', 2500);

        $logs = NutritionLog::query()->where('player_id', $player->id)
            ->whereDate('log_date', '>=', $from)->whereDate('log_date', '<=', $to)
            ->selectRaw('log_date, SUM(calories) calories, SUM(protein_g) protein_g, SUM(carbs_g) carbs_g, SUM(fat_g) fat_g, COUNT(*) entries')
            ->groupBy('log_date')->get()->keyBy(fn ($r) => $r->log_date->toDateString());
        $water = WaterLog::query()->where('player_id', $player->id)
            ->whereDate('log_date', '>=', $from)->whereDate('log_date', '<=', $to)
            ->selectRaw('log_date, SUM(amount_ml) amount')->groupBy('log_date')->get()
            ->keyBy(fn ($r) => $r->log_date->toDateString());
        $targets = NutritionTarget::query()->where('player_id', $player->id)
            ->whereDate('effective_from', '<=', $to)->orderBy('effective_from')->get();

        $series = [];
        $counted = 0;
        $adherent = 0;
        $loggedDays = 0;
        $sum = array_fill_keys(FoodItem::MACROS, 0.0);

        foreach (CarbonPeriod::create($from, $to) as $day) {
            $d = $day->toDateString();
            $target = $targets->filter(fn ($t) => $t->effective_from->toDateString() <= $d)->last();
            $row = $logs->get($d);
            $calories = round((float) ($row->calories ?? 0), 2);
            $hasLogs = $row !== null;
            $isAdherent = null;
            if ($target?->calories && $d <= $today) {
                $counted++;
                $isAdherent = $hasLogs && abs($calories - $target->calories) / $target->calories <= $tolerance;
                $adherent += $isAdherent ? 1 : 0;
            }
            if ($hasLogs) {
                $loggedDays++;
                foreach (FoodItem::MACROS as $macro) {
                    $sum[$macro] += (float) $row->{$macro};
                }
            }
            $series[] = [
                'date' => $d,
                'calories' => $calories,
                'protein_g' => round((float) ($row->protein_g ?? 0), 2),
                'carbs_g' => round((float) ($row->carbs_g ?? 0), 2),
                'fat_g' => round((float) ($row->fat_g ?? 0), 2),
                'entries' => (int) ($row->entries ?? 0),
                'water_ml' => (int) ($water->get($d)->amount ?? 0),
                'target_calories' => $target?->calories,
                'target_protein_g' => $target?->protein_g,
                'target_carbs_g' => $target?->carbs_g,
                'target_fat_g' => $target?->fat_g,
                'target_water_ml' => $target?->water_ml ?? $waterDefault,
                'adherent' => $isAdherent,
            ];
        }

        return [
            'from' => $from,
            'to' => $to,
            'series' => $series,
            'averages' => array_map(fn ($v) => $loggedDays ? round($v / $loggedDays, 1) : 0, $sum),
            'logged_days' => $loggedDays,
            'adherence' => [
                'tolerance_percent' => $tolerance * 100,
                'days_counted' => $counted,
                'days_adherent' => $adherent,
                'percent' => $counted ? round($adherent / $counted * 100, 1) : null,
            ],
        ];
    }
}
