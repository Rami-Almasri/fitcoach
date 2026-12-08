<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Spatie\Translatable\HasTranslations;

/** Gym-configured leaderboard shown to members. */
class Leaderboard extends Model
{
    use Auditable, BelongsToGym, HasTranslations;

    public const METRICS = ['points', 'xp', 'workouts', 'prs', 'streak'];

    public const PERIODS = ['week', 'month', 'all_time'];

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'name', 'metric', 'period', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'sort_order' => 'integer'];
    }
}
