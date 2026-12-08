<?php

namespace App\Services\Exercises;

use App\Models\User;
use App\Services\Media\MediaService;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Shared helpers for exercise-library models (all use the SharedLibrary trait):
 * ownership, translations input, per-gym unique slugs, visibility constraints, images.
 */
class LibrarySupport
{
    public function __construct(private TenantContext $tenant, private MediaService $media)
    {
    }

    /** Gym that new rows are created in: current tenant, or NULL (platform) for a super admin in platform mode. */
    public function targetGymId(): ?int
    {
        return $this->tenant->id();
    }

    /** Constraint for BelongsToTenant: referenced rows must be platform rows or rows of $gymId (never another gym's). */
    public static function visibleTo(?int $gymId): Closure
    {
        return function (Builder $q) use ($gymId) {
            $column = $q->getModel()->qualifyColumn('gym_id');
            $gymId === null
                ? $q->whereNull($column)
                : $q->where(fn (Builder $w) => $w->whereNull($column)->orWhere($column, $gymId));
        };
    }

    /**
     * In platform mode (super admin without X-Gym-Id the gym scope is bypassed) admin lists default to platform rows;
     * ?filter[gym_id]=X lets the operator inspect a gym's rows.
     */
    public function applyPlatformDefault(Builder $query, ?string $gymFilter): void
    {
        if ($this->tenant->has() || ! $this->tenant->isBypassed()) {
            return;
        }
        $column = $query->getModel()->qualifyColumn('gym_id');
        if ($gymFilter !== null && $gymFilter !== '' && ctype_digit($gymFilter)) {
            $query->where($column, (int) $gymFilter);
        } elseif ($gymFilter !== 'all') {
            $query->whereNull($column);
        }
    }

    public function assertEditable(Model $model, User $user): void
    {
        if (! $model->isEditableBy($user)) {
            abort(403, __('api.forbidden'));
        }
    }

    /**
     * Apply translatable input to a model. Accepts per field: null (clear), string (current locale),
     * or {locale: text} (empty text removes that locale).
     */
    public function applyTranslations(Model $model, array $data, array $fields): void
    {
        foreach ($fields as $field) {
            if (! array_key_exists($field, $data)) {
                continue;
            }
            $value = $data[$field];
            if ($value === null || $value === '') {
                $model->setAttribute($field, null);
                continue;
            }
            if (is_string($value)) {
                $model->setTranslation($field, app()->getLocale(), $value);
                continue;
            }
            foreach ((array) $value as $locale => $text) {
                if ($text === null || trim((string) $text) === '') {
                    $model->forgetTranslation($field, $locale);
                } else {
                    $model->setTranslation($field, $locale, (string) $text);
                }
            }
        }
    }

    /** Best source text for a slug: English, then any locale, then a fallback. */
    public function slugSource(mixed $name): string
    {
        if (is_string($name)) {
            return $name;
        }
        if (is_array($name)) {
            return (string) ($name['en'] ?? collect($name)->filter()->first() ?? '');
        }

        return '';
    }

    /**
     * Unique slug per gym (platform rows share the NULL namespace — enforced here because a UNIQUE index
     * allows several NULL gym_id rows). Includes soft-deleted rows so restores never collide.
     *
     * @param class-string<Model> $class
     */
    public function uniqueSlug(string $class, string $source, ?int $gymId, ?int $ignoreId = null, ?string $explicit = null): string
    {
        if ($explicit !== null && $explicit !== '') {
            $slug = Str::slug($explicit);
            if ($slug === '' || $this->slugTaken($class, $slug, $gymId, $ignoreId)) {
                throw ValidationException::withMessages(['slug' => [__('validation.unique', ['attribute' => 'slug'])]]);
            }

            return $slug;
        }

        $base = Str::slug(Str::limit($source, 100, ''));
        if ($base === '') {
            $base = Str::slug(class_basename($class)).'-'.Str::lower(Str::random(6));
        }
        $slug = $base;
        $i = 2;
        while ($this->slugTaken($class, $slug, $gymId, $ignoreId)) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }

    /** @param class-string<Model> $class */
    public function slugTaken(string $class, string $slug, ?int $gymId, ?int $ignoreId = null): bool
    {
        $query = $class::withoutGymScope()->where('slug', $slug);
        if (in_array(\Illuminate\Database\Eloquent\SoftDeletes::class, class_uses_recursive($class), true)) {
            $query->withTrashed();
        }
        $gymId === null ? $query->whereNull('gym_id') : $query->where('gym_id', $gymId);
        if ($ignoreId) {
            $query->whereKeyNot($ignoreId);
        }

        return $query->exists();
    }

    /** Store a public library image; returns the path on the public disk. */
    public function storeImage(UploadedFile $file, ?int $gymId, string $folder): string
    {
        return $this->media->storePublicImage($file, ($gymId ? "gyms/{$gymId}" : 'platform')."/library/{$folder}");
    }

    public function deleteImage(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete($path);
        }
    }

    /** Case-insensitive search on a JSON translatable column (any locale) and optional plain columns. */
    public static function searchJson(Builder $query, ?string $term, string $jsonColumn = 'name', array $plain = ['slug']): void
    {
        $term = trim((string) $term);
        if ($term === '') {
            return;
        }
        $like = '%'.addcslashes(mb_strtolower(Str::limit($term, 100, '')), '%_\\').'%';
        $model = $query->getModel();
        $query->where(function (Builder $q) use ($model, $jsonColumn, $plain, $like) {
            $q->whereRaw('LOWER('.$model->qualifyColumn($jsonColumn).') LIKE ?', [$like]);
            foreach ($plain as $column) {
                $q->orWhere($model->qualifyColumn($column), 'like', $like);
            }
        });
    }

    /** Order by the translated value of a JSON column in the current locale (falls back to English). */
    public static function orderByTranslation(Builder $query, string $column, string $direction): void
    {
        $col = $query->getModel()->qualifyColumn($column);
        $direction = $direction === 'desc' ? 'desc' : 'asc';
        $locale = preg_replace('/[^a-z_-]/i', '', app()->getLocale());
        $query->orderByRaw("COALESCE(JSON_UNQUOTE(JSON_EXTRACT({$col}, '$.\"{$locale}\"')), JSON_UNQUOTE(JSON_EXTRACT({$col}, '$.\"en\"'))) {$direction}");
    }
}
