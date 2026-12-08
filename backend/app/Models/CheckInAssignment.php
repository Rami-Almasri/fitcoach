<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CheckInAssignment extends Model
{
    use BelongsToGym;

    protected $fillable = ['gym_id', 'form_id', 'player_id', 'start_date', 'next_due_at', 'active', 'assigned_by'];

    protected function casts(): array
    {
        return ['start_date' => 'date', 'next_due_at' => 'datetime', 'active' => 'boolean'];
    }

    public function form(): BelongsTo
    {
        return $this->belongsTo(CheckInForm::class, 'form_id')->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function checkIns(): HasMany
    {
        return $this->hasMany(CheckIn::class, 'assignment_id');
    }
}
