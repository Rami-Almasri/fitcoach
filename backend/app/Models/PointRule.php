<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

/** Points/XP awarded per domain event. gym_id NULL = platform default; a gym row with the same event_key overrides it. */
class PointRule extends Model
{
    use Auditable, HasTranslations, SharedLibrary;

    public const EVENTS = ['workout.completed', 'pr.created', 'checkin.submitted', 'habit.logged', 'challenge.completed', 'login.daily'];

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'event_key', 'name', 'points', 'xp', 'daily_cap', 'is_active'];

    protected function casts(): array
    {
        return ['points' => 'integer', 'xp' => 'integer', 'daily_cap' => 'integer', 'is_active' => 'boolean'];
    }
}
