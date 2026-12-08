<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgramReview extends Model
{
    use BelongsToGym;

    public const STATUSES = ['pending', 'approved', 'rejected'];

    protected $fillable = [
        'gym_id', 'listing_id', 'user_id', 'purchase_id', 'rating', 'title', 'body', 'status',
        'verified_purchase', 'moderated_by', 'moderated_at',
    ];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'verified_purchase' => 'boolean', 'moderated_at' => 'datetime'];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(MarketplaceListing::class, 'listing_id')->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function purchase(): BelongsTo
    {
        return $this->belongsTo(ProgramPurchase::class, 'purchase_id');
    }
}
