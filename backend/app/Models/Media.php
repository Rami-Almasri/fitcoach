<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

/**
 * Central media record. Not globally tenant-scoped because platform library media (gym_id NULL)
 * is shared; access is checked in MediaService / controllers.
 */
class Media extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'uuid', 'gym_id', 'uploaded_by', 'model_type', 'model_id', 'collection', 'disk', 'path', 'thumbnail_path',
        'original_name', 'mime_type', 'kind', 'size', 'width', 'height', 'duration_seconds', 'is_private', 'meta',
    ];

    protected $hidden = ['path', 'thumbnail_path', 'disk'];

    protected function casts(): array
    {
        return ['is_private' => 'boolean', 'meta' => 'array'];
    }

    public function model(): MorphTo
    {
        return $this->morphTo();
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /** Public URL for public files; short-lived signed URL for private ones. */
    public function url(bool $thumbnail = false): ?string
    {
        $path = $thumbnail ? ($this->thumbnail_path ?? $this->path) : $this->path;
        if (! $path) {
            return null;
        }
        if (! $this->is_private) {
            return Storage::disk($this->disk)->url($path);
        }

        return URL::temporarySignedRoute('media.private', now()->addMinutes(30), [
            'media' => $this->uuid,
            'thumb' => $thumbnail ? 1 : 0,
        ]);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'collection' => $this->collection,
            'kind' => $this->kind,
            'mime_type' => $this->mime_type,
            'original_name' => $this->original_name,
            'size' => $this->size,
            'width' => $this->width,
            'height' => $this->height,
            'duration_seconds' => $this->duration_seconds,
            'is_private' => $this->is_private,
            'url' => $this->url(),
            'thumbnail_url' => $this->url(true),
            'meta' => $this->meta,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
