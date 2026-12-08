<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkoutExerciseGroup extends Model
{
    public const TYPES = ['straight', 'superset', 'giant_set', 'circuit', 'emom', 'amrap'];

    protected $fillable = [
        'workout_id', 'group_key', 'group_type', 'order', 'rounds', 'time_cap_seconds', 'emom_interval_seconds',
        'rest_seconds', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'order' => 'integer', 'rounds' => 'integer', 'time_cap_seconds' => 'integer',
            'emom_interval_seconds' => 'integer', 'rest_seconds' => 'integer',
        ];
    }

    public function workout(): BelongsTo
    {
        return $this->belongsTo(Workout::class);
    }

    public function exercises(): HasMany
    {
        return $this->hasMany(WorkoutExercise::class, 'group_id')->orderBy('order');
    }
}
