<?php

namespace App\Http\Resources\Progress;

use App\Services\Progress\UnitConverter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlayerMeasurementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $type = $this->relationLoaded('type') ? $this->type : null;
        $display = $type ? app(UnitConverter::class)->toDisplay($type, $this->value, $this->unit) : ['value' => $this->value, 'unit' => $this->unit];

        return [
            'id' => $this->id,
            'player_id' => $this->player_id,
            'measurement_type_id' => $this->measurement_type_id,
            'type' => $type ? ['id' => $type->id, 'slug' => $type->slug, 'name' => $type->name, 'unit_kind' => $type->unit_kind] : null,
            'value' => $this->value,
            'unit' => $this->unit,
            'display_value' => $display['value'],
            'display_unit' => $display['unit'],
            'measured_at' => $this->measured_at?->toDateString(),
            'note' => $this->note,
            'recorded_by' => $this->whenLoaded('recorder', fn () => $this->recorder ? ['id' => $this->recorder->id, 'name' => $this->recorder->name] : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
