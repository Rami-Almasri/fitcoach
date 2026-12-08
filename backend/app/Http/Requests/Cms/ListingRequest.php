<?php

namespace App\Http\Requests\Cms;

use App\Models\MarketplaceListing;
use App\Rules\Cms\Translatable;
use App\Services\Cms\ContentSanitizer;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

/** Coach-owned marketplace listing (create/update). Status changes go through submit/archive endpoints. */
class ListingRequest extends CmsRequest
{
    public function rules(): array
    {
        $listing = $this->route('listing');
        $creating = ! $listing;
        $gymId = tenant()->id();

        $programRule = ['nullable', 'integer'];
        if (Schema::hasTable('programs')) {
            $programRule[] = Rule::exists('programs', 'id')->where('gym_id', $gymId)->whereNull('deleted_at');
        }

        return [
            'title' => [$creating ? 'required' : 'sometimes', new Translatable(150, true)],
            'slug' => [$creating ? 'required' : 'sometimes', ...$this->slugRule(),
                Rule::unique('marketplace_listings', 'slug')->where('gym_id', $gymId)->ignore($listing?->id)],
            'description' => ['nullable', new Translatable(10000)],
            'target_audience' => ['nullable', new Translatable(1000)],
            'program_id' => $programRule,
            'cover_media_id' => ['nullable', 'integer', Rule::exists('media', 'id')->where('gym_id', $gymId)->where('is_private', false)->whereNull('deleted_at')],
            'price' => [$creating ? 'required' : 'sometimes', 'numeric', 'min:0', 'max:99999'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
            'duration_weeks' => ['nullable', 'integer', 'min:1', 'max:104'],
            'difficulty' => ['nullable', Rule::in(MarketplaceListing::DIFFICULTIES)],
            'included_features' => ['nullable', 'array'],
            'included_features.*' => ['array', 'max:20'],
            'included_features.*.*' => ['string', 'max:200'],
        ];
    }

    public function payload(): array
    {
        $data = collect($this->validated())->only(['slug', 'program_id', 'cover_media_id', 'price', 'duration_weeks', 'difficulty'])->all();
        if ($this->has('currency')) {
            $data['currency'] = strtoupper($this->validated('currency'));
        }
        foreach (['title' => false, 'description' => true, 'target_audience' => false] as $f => $md) {
            if ($this->has($f)) {
                $data[$f] = $this->translatable($f, $md);
            }
        }
        if ($this->has('included_features')) {
            $features = [];
            foreach ((array) $this->validated('included_features') as $locale => $list) {
                if (is_string($locale) && preg_match('/^[a-z]{2}([_-][A-Za-z]{2,4})?$/', $locale)) {
                    $features[$locale] = array_values(array_filter(array_map(fn ($v) => ContentSanitizer::text($v), $list)));
                }
            }
            $data['included_features'] = $features ?: null;
        }

        return $data;
    }
}
