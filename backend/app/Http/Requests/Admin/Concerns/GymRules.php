<?php

namespace App\Http\Requests\Admin\Concerns;

use App\Models\Gym;
use App\Rules\Admin\TranslatableValue;
use App\Services\Admin\PlayerRules;
use App\Support\Admin\Iso4217;
use Illuminate\Validation\Rule;

/** Shared validation for gym profile fields (platform CRUD and "my gym"). */
trait GymRules
{
    public const HEX_COLOR = '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/';

    protected function gymProfileRules(bool $creating, ?Gym $gym = null, bool $platform = true): array
    {
        $req = $creating ? 'required' : 'sometimes';

        $rules = [
            'name' => [$req, 'string', 'max:150'],
            'description' => ['sometimes', 'nullable', new TranslatableValue(5000)],
            'email' => ['sometimes', 'nullable', 'email', 'max:191'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2', 'regex:/^[A-Z]{2}$/'],
            'website' => ['sometimes', 'nullable', 'url', 'max:255'],
            'timezone' => ['sometimes', 'string', 'timezone:all'],
            'currency' => ['sometimes', 'string', 'size:3', Rule::in(Iso4217::CODES)],
            'locale' => ['sometimes', 'string', Rule::exists('languages', 'code')->where('is_active', true)],

            'social_links' => ['sometimes', 'nullable', 'array:'.implode(',', PlayerRules::SOCIAL_NETWORKS)],
            'social_links.*' => ['nullable', 'string', 'max:255'],
            'social_links.website' => ['nullable', 'url', 'max:255'],
            'social_links.facebook' => ['nullable', 'url', 'max:255'],
            'social_links.instagram' => ['nullable', 'url', 'max:255'],
            'social_links.x' => ['nullable', 'url', 'max:255'],
            'social_links.twitter' => ['nullable', 'url', 'max:255'],
            'social_links.tiktok' => ['nullable', 'url', 'max:255'],
            'social_links.youtube' => ['nullable', 'url', 'max:255'],
            'social_links.linkedin' => ['nullable', 'url', 'max:255'],

            'business_hours' => ['sometimes', 'nullable', 'array:'.implode(',', PlayerRules::WEEKDAYS)],
            'business_hours.*' => ['array:closed,open,close'],
            'business_hours.*.closed' => ['sometimes', 'boolean'],
            'business_hours.*.open' => ['nullable', 'date_format:H:i'],
            'business_hours.*.close' => ['nullable', 'date_format:H:i'],

            'branding' => ['sometimes', 'nullable', 'array:app_name,primary_color,secondary_color,accent_color,font_family,email_sender_name,support_email,default_theme'],
            'branding.app_name' => ['nullable', 'string', 'max:80'],
            'branding.primary_color' => ['nullable', 'string', 'regex:'.self::HEX_COLOR],
            'branding.secondary_color' => ['nullable', 'string', 'regex:'.self::HEX_COLOR],
            'branding.accent_color' => ['nullable', 'string', 'regex:'.self::HEX_COLOR],
            'branding.font_family' => ['nullable', 'string', 'max:80', 'regex:/^[\pL\pN \-,\'"]+$/u'],
            'branding.email_sender_name' => ['nullable', 'string', 'max:80'],
            'branding.support_email' => ['nullable', 'email', 'max:191'],
            'branding.default_theme' => ['nullable', Rule::in(['light', 'dark', 'system'])],
        ];

        if ($platform) {
            $rules['slug'] = ['sometimes', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('gyms', 'slug')->ignore($gym?->id)];
            $rules['status'] = ['sometimes', Rule::in(Gym::STATUSES)];
            $rules['trial_ends_at'] = ['sometimes', 'nullable', 'date'];
        }

        return $rules;
    }

    /** Cross-field check: each open weekday needs open < close. */
    protected function validateBusinessHours($validator): void
    {
        $hours = $this->input('business_hours');
        if (! is_array($hours)) {
            return;
        }
        foreach ($hours as $day => $slot) {
            if (! is_array($slot) || filter_var($slot['closed'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                continue;
            }
            $open = $slot['open'] ?? null;
            $close = $slot['close'] ?? null;
            if (! $open || ! $close) {
                $validator->errors()->add("business_hours.{$day}", __('validation.required', ['attribute' => "business_hours.{$day}.open/close"]));
            } elseif (is_string($open) && is_string($close) && strcmp($open, $close) >= 0) {
                $validator->errors()->add("business_hours.{$day}.close", __('validation.after', ['attribute' => 'close', 'date' => $open]));
            }
        }
    }
}
