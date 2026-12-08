<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class MembershipPlan extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const INTERVALS = ['one_time', 'day', 'week', 'month', 'year'];

    public array $translatable = ['name', 'description'];

    protected $fillable = [
        'gym_id', 'name', 'description', 'price', 'currency', 'billing_interval', 'interval_count', 'duration_days',
        'trial_days', 'features', 'included_modules', 'max_sessions', 'is_public', 'is_active', 'self_cancel_allowed',
        'sort_order', 'provider_price_id',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'interval_count' => 'integer',
            'duration_days' => 'integer',
            'trial_days' => 'integer',
            'max_sessions' => 'integer',
            'sort_order' => 'integer',
            'features' => 'array',
            'included_modules' => 'array',
            'is_public' => 'boolean',
            'is_active' => 'boolean',
            'self_cancel_allowed' => 'boolean',
        ];
    }

    public function memberships(): HasMany
    {
        return $this->hasMany(Membership::class, 'plan_id');
    }

    /** Auto-renewing plans: recurring interval without a fixed term. */
    public function isRecurring(): bool
    {
        return $this->billing_interval !== 'one_time' && ! $this->duration_days;
    }

    /** Price normalised to one month (MRR estimate). One-time plans contribute 0. */
    public function monthlyValue(?float $price = null): float
    {
        $price ??= (float) $this->price;
        $count = max(1, (int) $this->interval_count);

        return match ($this->billing_interval) {
            'day' => $price * 30 / $count,
            'week' => $price * 52 / 12 / $count,
            'month' => $price / $count,
            'year' => $price / (12 * $count),
            default => 0.0,
        };
    }

    /** Localised feature bullets (each bullet is a {locale: text} map or a plain string). */
    public function localizedFeatures(?string $locale = null): array
    {
        $locale ??= app()->getLocale();
        $fallback = config('app.fallback_locale', 'en');

        return collect($this->features ?? [])->map(function ($f) use ($locale, $fallback) {
            if (is_array($f)) {
                return $f[$locale] ?? $f[$fallback] ?? (reset($f) ?: '');
            }

            return (string) $f;
        })->values()->all();
    }
}
