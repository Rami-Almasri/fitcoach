<?php

namespace App\Http\Resources\Training;

use App\Models\ProgramAssignment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProgramAssignment */
class ProgramAssignmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var ProgramAssignment $a */
        $a = $this->resource;

        return [
            'id' => $a->id,
            'program_id' => $a->program_id,
            'program' => $this->whenLoaded('program', fn () => $a->program ? [
                'id' => $a->program->id, 'name' => $a->program->name, 'duration_weeks' => $a->program->duration_weeks,
            ] : null),
            'player_id' => $a->player_id,
            'player' => $this->whenLoaded('player', fn () => $a->player ? [
                'id' => $a->player->id, 'name' => $a->player->relationLoaded('user') ? $a->player->user?->name : null,
            ] : null),
            'assigned_by' => $this->whenLoaded('assigner', fn () => $a->assigner ? ['id' => $a->assigner->id, 'name' => $a->assigner->name] : null),
            'start_date' => $a->start_date?->toDateString(),
            'end_date' => $a->end_date?->toDateString(),
            'timezone' => $a->timezone,
            'status' => $a->status,
            'paused_at' => $a->paused_at?->toIso8601String(),
            'resumed_at' => $a->resumed_at?->toIso8601String(),
            'total_paused_days' => $a->total_paused_days,
            'replaced_by_id' => $a->replaced_by_id,
            'notes' => $a->notes,
            'progress' => $this->when(isset($a->progress_stats), fn () => $a->progress_stats),
            'created' => $this->when(isset($a->was_created), fn () => (bool) $a->was_created),
            'created_at' => $a->created_at?->toIso8601String(),
        ];
    }
}
