<?php

namespace App\Http\Requests\Admin\Coach;

use App\Models\Coach;
use App\Rules\Admin\TranslatableValue;
use App\Services\Admin\PlayerRules;
use App\Services\Media\MediaService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** Create (POST) / update (PUT|PATCH) a coach: user account + coach profile. */
class CoachRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can($this->isMethod('post') ? 'coaches.create' : 'coaches.update');
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        /** @var Coach|null $coach */
        $coach = $this->route('coach');
        $req = $creating ? 'required' : 'sometimes';
        $gymId = tenant()->id() ?? $coach?->gym_id;

        return [
            'first_name' => [$req, 'string', 'max:100'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'email' => [$req, 'email', 'max:191', Rule::unique('users', 'email')->ignore($coach?->user_id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'locale' => ['sometimes', 'nullable', Rule::exists('languages', 'code')],
            'timezone' => ['sometimes', 'nullable', 'timezone:all'],
            'password' => ['sometimes', 'nullable', 'string', Password::min((int) settings('security.password_min_length', 8))],
            'send_invite' => ['sometimes', 'boolean'],
            'avatar' => MediaService::rules(['image']),
            'role_id' => ['sometimes', 'nullable', 'integer', Rule::exists('roles', 'id')->where('gym_id', $gymId)],

            'bio' => ['sometimes', 'nullable', new TranslatableValue(5000)],
            'specialization' => ['sometimes', 'nullable', new TranslatableValue(255)],
            'certifications' => ['sometimes', 'nullable', 'array', 'max:30'],
            'certifications.*' => ['array:name,issuer,year'],
            'certifications.*.name' => ['required', 'string', 'max:150'],
            'certifications.*.issuer' => ['nullable', 'string', 'max:150'],
            'certifications.*.year' => ['nullable', 'integer', 'min:1950', 'max:'.now()->year],
            'years_experience' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:80'],
            'hire_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'status' => ['sometimes', Rule::in(Coach::STATUSES)],
            'is_public' => ['sometimes', 'boolean'],
            'accepts_new_clients' => ['sometimes', 'boolean'],
            'max_clients' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:10000'],
            'social_links' => ['sometimes', 'nullable', 'array:'.implode(',', PlayerRules::SOCIAL_NETWORKS)],
            'social_links.*' => ['nullable', 'string', 'max:255'],
            'availability' => ['sometimes', 'nullable', 'array:'.implode(',', PlayerRules::WEEKDAYS)],
            'availability.*' => ['array', 'max:12'],
            'availability.*.*' => ['array', 'size:2'],
            'availability.*.*.*' => ['date_format:H:i'],
            'custom_fields' => ['sometimes', 'nullable', 'array'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            $availability = $this->input('availability');
            if (! is_array($availability) || $v->errors()->hasAny(['availability', 'availability.*'])) {
                return;
            }
            foreach ($availability as $day => $slots) {
                if (! is_array($slots)) {
                    continue;
                }
                $sorted = collect($slots)->filter(fn ($s) => is_array($s) && count($s) === 2)->sortBy(fn ($s) => $s[0])->values();
                foreach ($sorted as $i => [$start, $end]) {
                    if (! is_string($start) || ! is_string($end) || strcmp($start, $end) >= 0) {
                        $v->errors()->add("availability.{$day}", __('validation.after', ['attribute' => 'end', 'date' => (string) $start]));
                        break;
                    }
                    if ($i > 0 && strcmp($sorted[$i - 1][1], $start) > 0) {
                        $v->errors()->add("availability.{$day}", __('validation.distinct', ['attribute' => "availability.{$day}"]));
                        break;
                    }
                }
            }
        });
    }
}
