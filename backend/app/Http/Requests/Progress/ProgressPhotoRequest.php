<?php

namespace App\Http\Requests\Progress;

use App\Models\ProgressPhoto;
use App\Services\Media\MediaService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProgressPhotoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return array_filter([
            'photo' => $creating ? array_merge(MediaService::rules(['image'], true), ['dimensions:min_width=50,min_height=50']) : null,
            'pose' => [$creating ? 'nullable' : 'sometimes', Rule::in(ProgressPhoto::POSES)],
            'custom_label' => ['nullable', 'string', 'max:80', 'required_if:pose,custom'],
            'taken_on' => [$creating ? 'nullable' : 'sometimes', 'date', 'before_or_equal:'.now()->addDay()->toDateString()],
            'weight_kg' => ['nullable', 'numeric', 'between:20,400'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'visibility' => ['sometimes', Rule::in(ProgressPhoto::VISIBILITIES)],
        ]);
    }
}
