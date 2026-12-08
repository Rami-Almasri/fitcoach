<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClassSession extends Model
{
    use BelongsToGym;

    public const STATUSES = ['scheduled', 'cancelled'];

    protected $fillable = ['gym_id', 'class_id', 'starts_at', 'ends_at', 'capacity', 'status'];

    protected function casts(): array
    {
        return ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'capacity' => 'integer'];
    }

    public function gymClass(): BelongsTo
    {
        return $this->belongsTo(GymClass::class, 'class_id')->withTrashed();
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(ClassBooking::class, 'session_id');
    }

    /** Requires gymClass loaded when no override is set. */
    public function effectiveCapacity(): int
    {
        return (int) ($this->capacity ?? $this->gymClass?->capacity ?? 0);
    }
}
