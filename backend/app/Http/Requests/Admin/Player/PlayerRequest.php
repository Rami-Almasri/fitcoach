<?php

namespace App\Http\Requests\Admin\Player;

use App\Models\Coach;
use App\Models\ExperienceLevel;
use App\Models\Player;
use App\Models\TrainingGoal;
use App\Rules\BelongsToTenant;
use App\Services\Admin\PlayerRules;
use App\Services\Media\MediaService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Create (POST) / update (PUT|PATCH) a player: user account + player profile + custom fields.
 * Setting `coach_id` requires `players.assign_coach` (otherwise 403).
 * Record-level authorization (coach relationship) is done by PlayerPolicy in the controller.
 */
class PlayerRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if ($this->filled('coach_id') && ! $user->can('players.assign_coach')) {
            return false;
        }

        return $this->isMethod('post') ? $user->can('players.create') : $user->can('players.update');
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        /** @var Player|null $player */
        $player = $this->route('player');
        $req = $creating ? 'required' : 'sometimes';

        return [
            'first_name' => [$req, 'string', 'max:100'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'email' => [$req, 'email', 'max:191', Rule::unique('users', 'email')->ignore($player?->user_id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'locale' => ['sometimes', 'nullable', Rule::exists('languages', 'code')],
            'timezone' => ['sometimes', 'nullable', 'timezone:all'],
            'password' => ['sometimes', 'nullable', 'string', Password::min((int) settings('security.password_min_length', 8))],
            'send_invite' => ['sometimes', 'boolean'],
            'avatar' => MediaService::rules(['image']),

            'coach_id' => ['sometimes', 'nullable', 'integer', BelongsToTenant::for(Coach::class)],
            'force' => ['sometimes', 'boolean'],
            'experience_level_id' => ['sometimes', 'nullable', 'integer', BelongsToTenant::for(ExperienceLevel::class)],
            'primary_goal_id' => ['sometimes', 'nullable', 'integer', BelongsToTenant::for(TrainingGoal::class)],
            'date_of_birth' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before:today', 'after:1900-01-01'],
            'gender' => ['sometimes', 'nullable', Rule::in(PlayerRules::GENDERS)],
            'height_cm' => ['sometimes', 'nullable', 'numeric', 'between:50,260'],
            'weight_kg' => ['sometimes', 'nullable', 'numeric', 'between:20,400'],
            'status' => ['sometimes', Rule::in(Player::STATUSES)],
            'start_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'emergency_contact_name' => ['sometimes', 'nullable', 'string', 'max:150'],
            'emergency_contact_phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'tags' => ['sometimes', 'nullable', 'array', 'max:30'],
            'tags.*' => ['string', 'max:40', 'distinct'],
            'preferences' => ['sometimes', 'nullable', 'array'],
            'profile_visibility' => ['sometimes', Rule::in(PlayerRules::VISIBILITIES)],
            'custom_fields' => ['sometimes', 'nullable', 'array'],
        ];
    }
}
