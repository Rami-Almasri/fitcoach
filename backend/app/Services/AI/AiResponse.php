<?php

namespace App\Services\AI;

/** Result of an AiProvider::complete() call. */
final class AiResponse
{
    public function __construct(
        public readonly bool $ok,
        public readonly ?string $text = null,
        public readonly ?string $error = null,
        public readonly string $provider = 'null',
        public readonly ?string $model = null,
        public readonly int $inputTokens = 0,
        public readonly int $outputTokens = 0,
        public readonly ?string $stopReason = null,
    ) {
    }

    public static function failure(string $error, string $provider = 'null', ?string $model = null): self
    {
        return new self(false, null, $error, $provider, $model);
    }

    public function tokens(): int
    {
        return $this->inputTokens + $this->outputTokens;
    }

    /** Parse the text as a JSON object (tolerates ```json fences / surrounding prose). */
    public function json(): ?array
    {
        if (! $this->text) {
            return null;
        }
        $text = trim($this->text);
        $start = strpos($text, '{');
        $end = strrpos($text, '}');
        if ($start === false || $end === false) {
            return null;
        }
        $decoded = json_decode(substr($text, $start, $end - $start + 1), true);

        return is_array($decoded) ? $decoded : null;
    }
}
