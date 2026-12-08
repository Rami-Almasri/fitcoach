<?php

namespace App\Services\AI;

use App\Contracts\AI\AiProvider;
use App\Services\AI\Providers\AnthropicAiProvider;
use App\Services\AI\Providers\NullAiProvider;
use App\Services\Integrations\IntegrationRegistry;

/** Picks the gym's AI provider from its enabled integrations (config fitcoach_ai.providers order); NullAiProvider otherwise. */
class AiProviderFactory
{
    /** Integration key => provider class. Register an OpenAI provider here once implemented. */
    public const DRIVERS = [
        'anthropic' => AnthropicAiProvider::class,
    ];

    public function __construct(private IntegrationRegistry $registry)
    {
    }

    public function forGym(?int $gymId = null): AiProvider
    {
        foreach (config('fitcoach_ai.providers', ['anthropic']) as $key) {
            $class = self::DRIVERS[$key] ?? null;
            $row = $class ? $this->registry->active($key, $gymId) : null;
            $creds = $row?->credentials ?? [];
            if ($row && ! empty($creds['api_key'])) {
                return new $class($creds, $row->settings ?? []);
            }
        }

        return new NullAiProvider();
    }
}
