<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One row per user per active day (see App\Http\Middleware\RecordDailyActivity). */
class UserDailyActivity extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'user_daily_activity';

    protected $fillable = ['user_id', 'date'];

    protected function casts(): array
    {
        return ['date' => 'date'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
