<?php

namespace App\Contracts\AI;

use App\Services\AI\AiResponse;

/** Large-language-model provider used for coach-reviewed drafts. */
interface AiProvider
{
    /** Provider key (null | anthropic | openai). */
    public function key(): string;

    /** False for the NullAiProvider (no provider configured). */
    public function isConfigured(): bool;

    /** @param array{system?: string, max_tokens?: int, model?: string} $options */
    public function complete(string $prompt, array $options = []): AiResponse;
}
