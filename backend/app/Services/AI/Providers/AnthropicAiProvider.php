<?php

namespace App\Services\AI\Providers;

use App\Contracts\AI\AiProvider;
use App\Contracts\Integrations\TestsConnection;
use App\Services\AI\AiResponse;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * Claude via the Anthropic Messages API (raw HTTP). Used only when the gym enabled the `anthropic`
 * integration with an API key. Model is configurable per gym (settings.model), default claude-sonnet-5.
 */
class AnthropicAiProvider implements AiProvider, TestsConnection
{
    public function __construct(private array $credentials = [], private array $settings = [])
    {
    }

    public function key(): string
    {
        return 'anthropic';
    }

    public function isConfigured(): bool
    {
        return ! empty($this->credentials['api_key']);
    }

    public function model(): string
    {
        return (string) (($this->settings['model'] ?? null) ?: config('fitcoach_integrations.anthropic.default_model', 'claude-sonnet-5'));
    }

    private function http(?string $apiKey = null)
    {
        return Http::baseUrl(rtrim((string) config('fitcoach_integrations.anthropic.base_url', 'https://api.anthropic.com'), '/'))
            ->withHeaders([
                'x-api-key' => $apiKey ?? (string) ($this->credentials['api_key'] ?? ''),
                'anthropic-version' => (string) config('fitcoach_integrations.anthropic.version', '2023-06-01'),
            ])
            ->acceptJson()
            ->asJson()
            ->timeout((int) config('fitcoach_integrations.anthropic.timeout', 120));
    }

    public function complete(string $prompt, array $options = []): AiResponse
    {
        $model = (string) ($options['model'] ?? $this->model());
        if (! $this->isConfigured()) {
            return AiResponse::failure(__('cms.ai_not_configured'), $this->key(), $model);
        }

        $body = [
            'model' => $model,
            'max_tokens' => (int) ($options['max_tokens'] ?? $this->settings['max_tokens'] ?? 16000),
            'messages' => [['role' => 'user', 'content' => $prompt]],
        ];
        if (! empty($options['system'])) {
            $body['system'] = $options['system'];
        }

        try {
            $res = $this->http()->post('/v1/messages', $body);
        } catch (ConnectionException) {
            return AiResponse::failure('Could not reach the Anthropic API.', $this->key(), $model);
        }

        if ($res->failed()) {
            return AiResponse::failure($res->json('error.message') ?: 'Anthropic API error (HTTP '.$res->status().').', $this->key(), $model);
        }

        $stop = $res->json('stop_reason');
        if ($stop === 'refusal') {
            return AiResponse::failure('The model declined this request.', $this->key(), $model);
        }
        $text = collect($res->json('content', []))->where('type', 'text')->pluck('text')->implode('');

        return new AiResponse(
            ok: $text !== '',
            text: $text,
            error: $text === '' ? 'Empty response from the model.' : null,
            provider: $this->key(),
            model: $res->json('model', $model),
            inputTokens: (int) $res->json('usage.input_tokens', 0),
            outputTokens: (int) $res->json('usage.output_tokens', 0),
            stopReason: $stop,
        );
    }

    /** Live check: list models (no tokens consumed). */
    public function testConnection(array $credentials, array $settings = []): array
    {
        try {
            $res = $this->http((string) ($credentials['api_key'] ?? ''))->get('/v1/models', ['limit' => 1]);
        } catch (ConnectionException) {
            return ['ok' => false, 'message' => 'Could not reach the Anthropic API.'];
        }

        return $res->successful()
            ? ['ok' => true, 'message' => 'Connected to Anthropic.']
            : ['ok' => false, 'message' => $res->json('error.message') ?: 'Anthropic rejected the credentials (HTTP '.$res->status().').'];
    }
}
