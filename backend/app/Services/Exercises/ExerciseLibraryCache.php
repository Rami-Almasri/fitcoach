<?php

namespace App\Services\Exercises;

use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Versioned cache for exercise-library lookups (muscles, equipment, categories, body map, filter facets).
 *
 * Keys embed the platform version and the gym version:
 *   exlib:{name}:{gym|p}:{locale}:{platformVersion}:{gymVersion}:{paramsHash}
 * Writing a platform row (gym_id NULL) bumps the platform version → every gym's keys miss.
 * Writing a gym row bumps only that gym's version. Old entries simply expire (TTL), so no tag support is needed.
 */
class ExerciseLibraryCache
{
    public const TTL_SECONDS = 21600; // 6h; correctness comes from versioning, TTL only bounds storage

    public function __construct(private TenantContext $tenant)
    {
    }

    public function remember(string $name, array $params, Closure $callback): mixed
    {
        return Cache::remember($this->key($name, $params), self::TTL_SECONDS, $callback);
    }

    public function key(string $name, array $params = []): string
    {
        $gymId = $this->tenant->id();
        ksort($params);

        return implode(':', [
            'exlib', $name, $gymId ?? 'p', app()->getLocale(),
            $this->version(null), $gymId ? $this->version($gymId) : '0',
            md5(json_encode($params)),
        ]);
    }

    /** Invalidate: null = platform content changed (affects all gyms), int = one gym's content changed. */
    public function bump(?int $gymId): void
    {
        Cache::forever($this->versionKey($gymId), Str::random(10));
    }

    public function version(?int $gymId): string
    {
        $key = $this->versionKey($gymId);
        $version = Cache::get($key);
        if (! $version) {
            $version = Str::random(10);
            Cache::forever($key, $version);
        }

        return (string) $version;
    }

    private function versionKey(?int $gymId): string
    {
        return 'exlib:version:'.($gymId ?? 'platform');
    }
}
