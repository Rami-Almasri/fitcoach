<?php

namespace App\Http\Requests\Library;

use App\Models\Exercise;
use App\Models\ExerciseMedia;
use App\Rules\Translatable;
use App\Rules\VideoUrl;
use App\Services\Media\MediaService;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Add / update an exercise media item: either an uploaded `file` (image/gif/video, MIME-whitelisted by MediaService)
 * or an `external_url` (https; YouTube/Vimeo recognised). Authorization is on the parent exercise.
 */
class ExerciseMediaRequest extends LibraryFormRequest
{
    protected string $routeKey = 'exercise';

    protected function modelClass(): string
    {
        return Exercise::class;
    }

    public function isCreateMedia(): bool
    {
        return $this->route('media') === null;
    }

    public function rules(): array
    {
        $create = $this->isCreateMedia();

        return [
            'type' => [$create ? 'required' : 'sometimes', Rule::in(ExerciseMedia::TYPES)],
            'file' => array_merge(
                MediaService::rules(['image', 'video']),
                $create ? ['required_without:external_url', 'prohibits:external_url'] : ['prohibits:external_url']
            ),
            'external_url' => ['nullable', 'string', new VideoUrl],
            'caption' => ['nullable', new Translatable(300, false)],
            'language' => ['nullable', 'string', 'max:10', 'regex:/^[a-z]{2}(-[A-Za-z]{2})?$/'],
            'duration_seconds' => ['nullable', 'integer', 'min:0', 'max:36000'],
            'is_primary' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(ExerciseMedia::STATUSES)],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:10000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $file = $this->file('file');
            if (! $file || $v->errors()->has('file')) {
                return;
            }
            $type = $this->input('type');
            $mime = (string) $file->getMimeType();
            $ok = match ($type) {
                'image' => in_array($mime, MediaService::MIMES['image'], true),
                'video' => in_array($mime, MediaService::MIMES['video'], true),
                'animation' => $mime === 'image/gif' || in_array($mime, MediaService::MIMES['video'], true) || $mime === 'image/webp',
                default => true,
            };
            if (! $ok) {
                $v->errors()->add('file', "The uploaded file does not match the media type \"{$type}\".");
            }
        });
    }
}
