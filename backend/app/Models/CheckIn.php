<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CheckIn extends Model
{
    use BelongsToGym;

    public const STATUSES = ['pending', 'submitted', 'reviewed', 'overdue', 'missed'];

    /** Statuses in which the player can still submit. */
    public const OPEN = ['pending', 'overdue'];

    protected $fillable = [
        'gym_id', 'form_id', 'player_id', 'assignment_id', 'due_at', 'submitted_at', 'status',
        'coach_feedback', 'reviewed_by', 'reviewed_at', 'reminded_at',
    ];

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'submitted_at' => 'datetime', 'reviewed_at' => 'datetime', 'reminded_at' => 'datetime'];
    }

    public function form(): BelongsTo
    {
        return $this->belongsTo(CheckInForm::class, 'form_id')->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(CheckInAssignment::class, 'assignment_id');
    }

    public function answers(): HasMany
    {
        return $this->hasMany(CheckInAnswer::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by')->withTrashed();
    }

    public function isOpen(): bool
    {
        return in_array($this->status, self::OPEN, true);
    }
}
