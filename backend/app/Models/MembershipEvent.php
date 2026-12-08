<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Status history of a membership. */
class MembershipEvent extends Model
{
    use BelongsToGym;

    public const UPDATED_AT = null;

    protected $fillable = ['gym_id', 'membership_id', 'type', 'from_status', 'to_status', 'meta', 'user_id'];

    protected function casts(): array
    {
        return ['meta' => 'array'];
    }

    public function membership(): BelongsTo
    {
        return $this->belongsTo(Membership::class)->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
