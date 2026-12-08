<?php

namespace App\Services\AI\Providers;

use App\Contracts\AI\AiProvider;
use App\Services\AI\AiResponse;

/** Default provider when no AI integration is configured: always fails with a clear message — never fakes output. */
class NullAiProvider implements AiProvider
{
    public function key(): string
    {
        return 'null';
    }

    public function isConfigured(): bool
    {
        return false;
    }

    public function complete(string $prompt, array $options = []): AiResponse
    {
        return AiResponse::failure(__('cms.ai_not_configured'));
    }
}
