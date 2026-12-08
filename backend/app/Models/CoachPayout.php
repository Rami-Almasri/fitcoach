<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Placeholder payout ledger for marketplace coach earnings (admin-managed; no automatic transfers). */
class CoachPayout extends Model
{
    use Auditable, BelongsToGym;

    public const STATUSES = ['pending', 'paid'];

    protected $fillable = ['gym_id', 'coach_id', 'period', 'amount', 'currency', 'status', 'paid_at', 'reference', 'notes'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'paid_at' => 'datetime'];
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Coach::class);
    }
}
