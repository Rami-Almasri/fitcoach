<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HabitLog extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'habit_assignment_id', 'player_id', 'log_date', 'value', 'completed', 'note'];

    protected function casts(): array
    {
        return ['log_date' => 'date', 'value' => 'float', 'completed' => 'boolean'];
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(HabitAssignment::class, 'habit_assignment_id');
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }
}
