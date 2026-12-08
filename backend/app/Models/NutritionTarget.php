<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NutritionTarget extends Model
{
    use Auditable, BelongsToGym;

    protected $fillable = [
        'gym_id', 'player_id', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'water_ml', 'effective_from', 'notes', 'set_by',
    ];

    protected function casts(): array
    {
        return [
            'effective_from' => 'date',
            'calories' => 'integer',
            'protein_g' => 'float',
            'carbs_g' => 'float',
            'fat_g' => 'float',
            'water_ml' => 'integer',
        ];
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function setter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'set_by')->withTrashed();
    }

    /** Active target for a player on a date (latest effective_from <= date). */
    public static function activeFor(int $playerId, string $date): ?self
    {
        return static::query()->where('player_id', $playerId)
            ->whereDate('effective_from', '<=', $date)
            ->orderByDesc('effective_from')->orderByDesc('id')
            ->first();
    }
}
