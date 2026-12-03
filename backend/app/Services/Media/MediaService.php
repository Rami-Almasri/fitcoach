<?php

namespace App\Services\Media;

use App\Models\Media;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MediaService
{
    /** Whitelisted MIME types per media kind. Executables/scripts are never accepted. */
    public const MIMES = [
        'image' => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
        'video' => ['video/mp4', 'video/webm', 'video/quicktime'],
        'document' => ['application/pdf', 'text/csv', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ];

    /** Max sizes in KB per kind. */
    public const MAX_KB = ['image' => 10240, 'video' => 204800, 'document' => 20480];

    public function __construct(private TenantContext $tenant)
    {
    }

    /** Validation rule list for a FormRequest file field. */
    public static function rules(array $kinds = ['image'], bool $required = false): array
    {
        $mimes = collect($kinds)->flatMap(fn ($k) => self::MIMES[$k])->implode(',');
        $max = collect($kinds)->map(fn ($k) => self::MAX_KB[$k])->max();

        return [$required ? 'required' : 'nullable', 'file', "mimetypes:{$mimes}", "max:{$max}"];
    }

    public function store(
        UploadedFile $file,
        string $collection,
        ?Model $owner = null,
        bool $private = false,
        ?int $gymId = null,
        array $meta = [],
    ): Media {
        $mime = $file->getMimeType() ?? 'application/octet-stream';
        $kind = $this->kindFor($mime);
        if (! $kind) {
            throw ValidationException::withMessages(['file' => ['This file type is not allowed.']]);
        }
        if ($file->getSize() > self::MAX_KB[$kind] * 1024) {
            throw ValidationException::withMessages(['file' => ['The file is too large.']]);
        }

        $gymId ??= $this->tenant->id();
        $disk = $private ? 'local' : 'public';
        $dir = trim(($gymId ? "gyms/{$gymId}" : 'platform')."/{$collection}/".now()->format('Y/m'), '/');
        $ext = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'bin');
        $path = $file->storeAs($dir, Str::uuid().'.'.$ext, $disk);

        [$width, $height] = $kind === 'image' ? (@getimagesize($file->getRealPath()) ?: [null, null]) : [null, null];
        $thumb = $kind === 'image' ? $this->makeThumbnail($disk, $path, $mime) : null;

        return Media::create([
            'uuid' => (string) Str::uuid(),
            'gym_id' => $gymId,
            'uploaded_by' => auth()->id(),
            'model_type' => $owner?->getMorphClass(),
            'model_id' => $owner?->getKey(),
            'collection' => $collection,
            'disk' => $disk,
            'path' => $path,
            'thumbnail_path' => $thumb,
            'original_name' => Str::limit($file->getClientOriginalName(), 250, ''),
            'mime_type' => $mime,
            'kind' => $kind,
            'size' => $file->getSize(),
            'width' => $width,
            'height' => $height,
            'is_private' => $private,
            'meta' => $meta ?: null,
        ]);
    }

    /** Store an image and return its public path only (logos, avatars, covers). */
    public function storePublicImage(UploadedFile $file, string $dir): string
    {
        $mime = $file->getMimeType();
        if (! in_array($mime, self::MIMES['image'], true)) {
            throw ValidationException::withMessages(['file' => ['Only images are allowed.']]);
        }

        return $file->storeAs($dir, Str::uuid().'.'.($file->guessExtension() ?: 'jpg'), 'public');
    }

    public function delete(Media $media): void
    {
        Storage::disk($media->disk)->delete(array_filter([$media->path, $media->thumbnail_path]));
        $media->forceDelete();
    }

    public function kindFor(string $mime): ?string
    {
        foreach (self::MIMES as $kind => $mimes) {
            if (in_array($mime, $mimes, true)) {
                return $kind;
            }
        }

        return null;
    }

    private function makeThumbnail(string $disk, string $path, string $mime, int $max = 480): ?string
    {
        if (! function_exists('imagecreatefromstring') || $mime === 'image/gif') {
            return null;
        }
        try {
            $source = @imagecreatefromstring(Storage::disk($disk)->get($path));
            if (! $source) {
                return null;
            }
            [$w, $h] = [imagesx($source), imagesy($source)];
            $scale = min(1, $max / max($w, $h));
            $thumb = imagescale($source, max(1, (int) ($w * $scale)), max(1, (int) ($h * $scale)));
            ob_start();
            imagewebp($thumb, null, 80);
            $data = ob_get_clean();
            imagedestroy($source);
            imagedestroy($thumb);
            $thumbPath = preg_replace('/\.[^.]+$/', '', $path).'_thumb.webp';
            Storage::disk($disk)->put($thumbPath, $data);

            return $thumbPath;
        } catch (\Throwable) {
            return null;
        }
    }
}
