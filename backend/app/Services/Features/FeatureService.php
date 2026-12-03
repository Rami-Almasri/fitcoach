<?php

namespace App\Services\Features;

use App\Models\Feature;
use App\Models\GymFeature;
use App\Support\Tenancy\TenantContext;
use Illuminate\Support\Facades\Cache;

/**
 * Module / feature flags. `features` holds the catalogue and platform default;
 * `gym_features` overrides per tenant.
 */
class FeatureService
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function enabled(string $key, ?int $gymId = null): bool
    {
        return (bool) ($this->all($gymId)[$key] ?? false);
    }

    /** @return array<string,bool> */
    public function all(?int $gymId = null): array
    {
        $gymId ??= $this->tenant->id();

        return Cache::remember("features:{$this->version()}:".($gymId ?? 'platform'), 3600, function () use ($gymId) {
            $features = Feature::query()->get(['id', 'key', 'default_enabled', 'is_active']);
            $overrides = $gymId
                ? GymFeature::where('gym_id', $gymId)->pluck('enabled', 'feature_id')
                : collect();

            return $features->mapWithKeys(fn ($f) => [
                $f->key => $f->is_active && (bool) ($overrides[$f->id] ?? $f->default_enabled),
            ])->all();
        });
    }

    public function setForGym(int $gymId, array $values): void
    {
        $features = Feature::whereIn('key', array_keys($values))->get()->keyBy('key');
        foreach ($values as $key => $enabled) {
            if ($feature = $features->get($key)) {
                GymFeature::updateOrCreate(
                    ['gym_id' => $gymId, 'feature_id' => $feature->id],
                    ['enabled' => (bool) $enabled]
                );
            }
        }
        $this->flush();
    }

    public function flush(): void
    {
        Cache::forever('features:version', $this->version() + 1);
    }

    private function version(): int
    {
        return (int) Cache::get('features:version', 0);
    }
}
