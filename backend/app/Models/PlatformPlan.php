<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

/** SaaS plan sold by the platform to gyms (platform catalogue, not tenant scoped). */
class PlatformPlan extends Model
{
    use Auditable, HasTranslations, SoftDeletes;

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'slug', 'name', 'description', 'price', 'currency', 'interval', 'max_coaches', 'max_players',
        'included_modules', 'trial_days', 'is_active', 'sort_order', 'provider_price_id',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'max_coaches' => 'integer',
            'max_players' => 'integer',
            'trial_days' => 'integer',
            'sort_order' => 'integer',
            'included_modules' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(GymSubscription::class);
    }
}
