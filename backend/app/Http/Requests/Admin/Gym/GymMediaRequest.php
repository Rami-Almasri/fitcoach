<?php

namespace App\Http\Requests\Admin\Gym;

use App\Services\Media\MediaService;
use Illuminate\Foundation\Http\FormRequest;

/** Multipart upload for logo / favicon / cover / avatar. Authorization is done by the route. */
class GymMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = MediaService::rules(['image'], true);
        $rules[] = 'max:5120';

        return ['file' => $rules];
    }
}
