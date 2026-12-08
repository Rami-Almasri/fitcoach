<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkoutExercise extends Model
{
    protected $fillable = [
        'workout_id', 'exercise_id', 'group_id', 'order', 'notes', 'coach_instructions', 'rest_seconds',
        'allow_substitution', 'tempo',
    ];

    protected function casts(): array
    {
        return ['order' => 'integer', 'rest_seconds' => 'integer', 'allow_substitution' => 'boolean'];
    }

    public function workout(): BelongsTo
    {
        return $this->belongsTo(Workout::class);
    }

    public function exercise(): BelongsTo
    {
        return $this->belongsTo(Exercise::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(WorkoutExerciseGroup::class, 'group_id');
    }

    public function sets(): HasMany
    {
        return $this->hasMany(WorkoutSet::class)->orderBy('order');
    }
}
