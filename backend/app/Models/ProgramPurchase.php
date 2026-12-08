<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ProgramPurchase extends Model
{
    use Auditable, BelongsToGym;

    public const STATUSES = ['pending', 'paid', 'refunded'];

    protected $fillable = [
        'gym_id', 'listing_id', 'user_id', 'player_id', 'reference', 'price', 'currency', 'payment_id', 'status',
        'purchased_at', 'access_granted_at', 'program_assignment_id', 'paid_key',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'purchased_at' => 'datetime',
            'access_granted_at' => 'datetime',
        ];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(MarketplaceListing::class, 'listing_id')->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function review(): HasOne
    {
        return $this->hasOne(ProgramReview::class, 'purchase_id');
    }

    public function isPaid(): bool
    {
        return $this->status === 'paid';
    }
}
