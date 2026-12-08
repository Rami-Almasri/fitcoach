<?php

namespace App\Services\AI;

use App\Models\AiDraft;
use App\Models\Exercise;
use App\Models\Player;
use Illuminate\Support\Carbon;

/**
 * Generates coach-reviewed AI drafts. Context sent to the provider is minimised and anonymised
 * (no names, emails or phone numbers). Output is stored as a suggestion; nothing is ever applied to a player.
 */
class AiDraftService
{
    public function __construct(private AiProviderFactory $factory)
    {
    }

    public function generate(AiDraft $draft): AiDraft
    {
        $provider = $this->factory->forGym($draft->gym_id);
        $model = method_exists($provider, 'model') ? $provider->model() : null;

        if (! $provider->isConfigured()) {
            $draft->forceFill(['status' => 'failed', 'provider' => $provider->key(), 'output' => null, 'error' => __('cms.ai_not_configured')])->save();

            return $draft;
        }

        $type = config("fitcoach_ai.types.{$draft->type}");
        $prompt = implode("\n\n", [
            $type['instruction'] ?? '',
            'Respond with JSON matching this schema: '.($type['schema'] ?? '{}'),
            'input = '.json_encode($this->context($draft), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
        ]);

        $response = $provider->complete($prompt, ['system' => config('fitcoach_ai.system_prompt')]);
        $json = $response->ok ? $response->json() : null;

        $draft->forceFill([
            'provider' => $response->provider,
            'model' => $response->model ?? $model,
            'tokens' => $response->tokens(),
            'status' => $json ? 'ready' : 'failed',
            'output' => $json,
            'error' => $json ? null : ($response->error ?? 'The AI response was not valid JSON.'),
        ])->save();

        return $draft;
    }

    /** Anonymised context for the prompt. */
    private function context(AiDraft $draft): array
    {
        $input = $draft->input ?? [];
        $context = collect($input)->except(['player_id'])->all();

        if ($draft->player_id) {
            $player = Player::withoutGymScope()->with(['experienceLevel', 'primaryGoal'])->find($draft->player_id);
            if ($player) {
                $context['client'] = array_filter([
                    'age' => $player->date_of_birth ? Carbon::parse($player->date_of_birth)->age : null,
                    'gender' => $player->gender,
                    'height_cm' => $player->height_cm,
                    'weight_kg' => $player->weight_kg,
                    'experience_level' => $player->experienceLevel?->getTranslation('name', 'en'),
                    'primary_goal' => $player->primaryGoal?->getTranslation('name', 'en'),
                ], fn ($v) => $v !== null);
            }
        }
        if (! empty($input['exercise_id']) && class_exists(Exercise::class)) {
            $exercise = Exercise::withoutGymScope()->find($input['exercise_id']);
            $context['exercise'] = $exercise ? ['name' => $exercise->getTranslation('name', 'en')] : null;
            unset($context['exercise_id']);
        }

        return $context;
    }
}
