<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgramDayWorkout extends Model
{
    protected $fillable = ['day_id', 'workout_id', 'order'];

    protected function casts(): array
    {
        return ['order' => 'integer'];
    }

    public function day(): BelongsTo
    {
        return $this->belongsTo(ProgramDay::class, 'day_id');
    }

    public function workout(): BelongsTo
    {
        return $this->belongsTo(Workout::class);
    }
}
