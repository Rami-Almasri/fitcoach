<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

/** Badge definition. criteria = {metric, operator, value, period}; evaluated by BadgeEvaluator (no hardcoded rules). */
class Badge extends Model
{
    use Auditable, HasTranslations, SharedLibrary, SoftDeletes;

    public const TIERS = ['bronze', 'silver', 'gold', 'platinum'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'slug', 'name', 'description', 'icon', 'color', 'tier', 'criteria', 'points_reward',
        'is_active', 'is_secret', 'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'criteria' => 'array',
            'points_reward' => 'integer',
            'is_active' => 'boolean',
            'is_secret' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function awards(): HasMany
    {
        return $this->hasMany(PlayerBadge::class);
    }
}
