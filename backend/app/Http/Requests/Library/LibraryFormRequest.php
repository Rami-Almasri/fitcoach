<?php

namespace App\Http\Requests\Library;

use App\Services\Exercises\LibrarySupport;
use App\Support\Tenancy\TenantContext;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Base request for shared-library writes. Resolves the target row from the route (tenant-scoped → 404 for other gyms),
 * authorizes ownership (platform rows → super admin only, gym rows → that gym) and exposes the gym that
 * referenced ids must belong to.
 */
abstract class LibraryFormRequest extends FormRequest
{
    protected string $routeKey = 'id';

    private ?Model $targetModel = null;

    private bool $targetResolved = false;

    /** @return class-string<Model> */
    abstract protected function modelClass(): string;

    /** Row being updated (null when creating). */
    public function target(): ?Model
    {
        if (! $this->targetResolved) {
            $this->targetResolved = true;
            $id = $this->route($this->routeKey);
            if ($id !== null) {
                $class = $this->modelClass();
                $query = $class::query();
                if (in_array(SoftDeletes::class, class_uses_recursive($class), true)) {
                    $query->withTrashed();
                }
                $this->targetModel = $query->findOrFail($id);
            }
        }

        return $this->targetModel;
    }

    public function isCreate(): bool
    {
        return $this->target() === null;
    }

    /** Gym that owns (or will own) the row; NULL = platform row. */
    public function targetGymId(): ?int
    {
        $target = $this->target();

        return $target ? $target->gym_id : app(TenantContext::class)->id();
    }

    public function authorize(): bool
    {
        $target = $this->target();

        return ! $target || $target->isEditableBy($this->user());
    }

    protected function req(): string
    {
        return $this->isCreate() ? 'required' : 'sometimes';
    }

    protected function visible(): Closure
    {
        return LibrarySupport::visibleTo($this->targetGymId());
    }

    protected function slugRules(): array
    {
        return ['nullable', 'string', 'max:120', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'];
    }

    protected function colorRules(): array
    {
        return ['nullable', 'string', 'regex:/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/'];
    }

    protected function identifierRules(): array
    {
        return ['nullable', 'string', 'max:128', 'regex:/^[A-Za-z0-9_.:\-]+$/'];
    }
}
