<?php

namespace App\Services\Progress;

use App\Models\MeasurementType;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class MeasurementService
{
    public function __construct(private UnitConverter $units)
    {
    }

    public function record(Player $player, array $data, User $actor): PlayerMeasurement
    {
        $type = MeasurementType::findOrFail($data['measurement_type_id']);
        [$value, $unit] = $this->units->toCanonical($type, (float) $data['value'], $data['unit'] ?? null);

        return DB::transaction(function () use ($player, $data, $actor, $type, $value, $unit) {
            $m = PlayerMeasurement::create([
                'gym_id' => $player->gym_id,
                'player_id' => $player->id,
                'measurement_type_id' => $type->id,
                'value' => $value,
                'unit' => $unit,
                'measured_at' => $data['measured_at'] ?? GymClock::today()->toDateString(),
                'note' => $data['note'] ?? null,
                'recorded_by' => $actor->id,
            ]);
            $this->syncPlayerWeight($player, $type);

            return $m->setRelation('type', $type)->setRelation('recorder', $actor);
        });
    }

    public function update(PlayerMeasurement $m, array $data): PlayerMeasurement
    {
        $type = isset($data['measurement_type_id']) ? MeasurementType::findOrFail($data['measurement_type_id']) : $m->type;
        if (array_key_exists('value', $data)) {
            [$value, $unit] = $this->units->toCanonical($type, (float) $data['value'], $data['unit'] ?? null);
            $m->value = $value;
            $m->unit = $unit;
        }
        $m->measurement_type_id = $type->id;
        foreach (['measured_at', 'note'] as $f) {
            if (array_key_exists($f, $data)) {
                $m->{$f} = $data[$f];
            }
        }

        return DB::transaction(function () use ($m, $type) {
            $m->save();
            $m->loadMissing('player');
            $this->syncPlayerWeight($m->player, $type);

            return $m->setRelation('type', $type);
        });
    }

    public function delete(PlayerMeasurement $m): void
    {
        $m->loadMissing(['type', 'player']);
        DB::transaction(function () use ($m) {
            $m->delete();
            $this->syncPlayerWeight($m->player, $m->type);
        });
    }

    /** Body-weight entries keep players.weight_kg in sync with the latest value. */
    private function syncPlayerWeight(Player $player, ?MeasurementType $type): void
    {
        if (! $type || $type->slug !== MeasurementType::BODY_WEIGHT) {
            return;
        }
        $latest = PlayerMeasurement::where('player_id', $player->id)
            ->where('measurement_type_id', $type->id)
            ->orderByDesc('measured_at')->orderByDesc('id')->first();
        if ($latest) {
            $player->forceFill(['weight_kg' => round($latest->value, 1)])->save();
        }
    }

    /**
     * Latest value per type with delta vs previous and vs first entry.
     *
     * @return array<int, array>
     */
    public function summary(Player $player): array
    {
        $rows = PlayerMeasurement::where('player_id', $player->id)
            ->orderBy('measured_at')->orderBy('id')
            ->get(['id', 'measurement_type_id', 'value', 'unit', 'measured_at']);
        if ($rows->isEmpty()) {
            return [];
        }
        $types = MeasurementType::withTrashed()->whereKey($rows->pluck('measurement_type_id')->unique())->get()->keyBy('id');

        return $rows->groupBy('measurement_type_id')
            ->map(function (Collection $list, $typeId) use ($types) {
                $type = $types->get($typeId);
                if (! $type) {
                    return null;
                }
                $first = $list->first();
                $latest = $list->last();
                $previous = $list->count() > 1 ? $list[$list->count() - 2] : null;
                $disp = fn (?float $v) => $this->units->toDisplay($type, $v, $latest->unit)['value'];
                $unit = $this->units->toDisplay($type, $latest->value, $latest->unit)['unit'];

                return [
                    'type' => $this->typeArray($type),
                    'unit' => $latest->unit,
                    'display_unit' => $unit,
                    'count' => $list->count(),
                    'latest' => ['id' => $latest->id, 'value' => $latest->value, 'display_value' => $disp($latest->value), 'date' => $latest->measured_at->toDateString()],
                    'previous' => $previous ? ['id' => $previous->id, 'value' => $previous->value, 'display_value' => $disp($previous->value), 'date' => $previous->measured_at->toDateString()] : null,
                    'first' => ['id' => $first->id, 'value' => $first->value, 'display_value' => $disp($first->value), 'date' => $first->measured_at->toDateString()],
                    'delta_previous' => $previous ? round($latest->value - $previous->value, 2) : null,
                    'delta_previous_display' => $previous ? round($disp($latest->value) - $disp($previous->value), 1) : null,
                    'delta_first' => $list->count() > 1 ? round($latest->value - $first->value, 2) : null,
                    'delta_first_display' => $list->count() > 1 ? round($disp($latest->value) - $disp($first->value), 1) : null,
                    'delta_first_percent' => $list->count() > 1 && $first->value != 0 ? round(($latest->value - $first->value) / $first->value * 100, 1) : null,
                ];
            })
            ->filter()
            ->sortBy(fn ($r) => [$types->get($r['type']['id'])->sort_order, $r['type']['id']])
            ->values()
            ->all();
    }

    /**
     * Chart series: [{type, unit, points:[{date, value}]}] with values in display units.
     *
     * @param  array<int,int>  $typeIds
     */
    public function series(Player $player, array $typeIds, ?string $from, ?string $to): array
    {
        $types = MeasurementType::withTrashed()->whereKey($typeIds)->orderBy('sort_order')->get();
        $rows = PlayerMeasurement::where('player_id', $player->id)
            ->whereIn('measurement_type_id', $types->pluck('id'))
            ->when($from, fn ($q) => $q->whereDate('measured_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('measured_at', '<=', $to))
            ->orderBy('measured_at')->orderBy('id')
            ->limit(5000)
            ->get(['id', 'measurement_type_id', 'value', 'unit', 'measured_at'])
            ->groupBy('measurement_type_id');

        return $types->map(function (MeasurementType $type) use ($rows) {
            $points = ($rows->get($type->id) ?? collect())
                // several entries on one day → keep the last one
                ->keyBy(fn ($r) => $r->measured_at->toDateString())
                ->map(fn ($r, $date) => ['date' => $date, 'value' => $this->units->toDisplay($type, $r->value, $r->unit)['value']])
                ->values();

            return [
                'type' => $this->typeArray($type),
                'unit' => $this->units->toDisplay($type, null, $type->canonicalUnit() ?: null)['unit'],
                'points' => $points->all(),
            ];
        })->values()->all();
    }

    /** Latest body-weight (kg) on or before a date. */
    public function weightOn(Player $player, string $date): ?float
    {
        $type = MeasurementType::where('slug', MeasurementType::BODY_WEIGHT)->orderByRaw('gym_id IS NULL')->first();
        if (! $type) {
            return null;
        }
        $m = PlayerMeasurement::where('player_id', $player->id)->where('measurement_type_id', $type->id)
            ->whereDate('measured_at', '<=', $date)->orderByDesc('measured_at')->orderByDesc('id')->first();

        return $m?->value;
    }

    public function typeArray(MeasurementType $type): array
    {
        return [
            'id' => $type->id,
            'slug' => $type->slug,
            'name' => $type->name,
            'unit_kind' => $type->unit_kind,
        ];
    }
}
