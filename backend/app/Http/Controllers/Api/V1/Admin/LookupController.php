<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\LookupRequest;
use App\Http\Requests\Admin\ReorderRequest;
use App\Http\Resources\Admin\LookupResource;
use App\Support\Admin\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Shared-library lookups (experience levels, training goals): list shows platform + gym rows;
 * gym admins edit only their own rows, super admins edit platform rows.
 */
abstract class LookupController extends AdminController
{
    /** @return class-string<Model> */
    abstract protected function model(): string;

    /** Non-translatable writable columns besides is_active / sort_order / slug. */
    abstract protected function extraFields(): array;

    public function index(Request $request): JsonResponse
    {
        $class = $this->model();
        $list = ListQuery::for($class::query(), $request)
            ->search(['slug', 'name'])
            ->filters([
                'is_active' => 'bool',
                'scope' => fn ($q, $v) => $v === 'global' ? $q->whereNull('gym_id') : ($v === 'gym' ? $q->whereNotNull('gym_id') : null),
            ])
            ->sorts(['sort_order', 'slug', 'created_at'], default: 'sort_order')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), LookupResource::class);
    }

    public function store(LookupRequest $request): JsonResponse
    {
        $class = $this->model();
        $data = $request->validated();
        /** @var Model $model */
        $model = new $class;
        // Super admin without a gym creates platform rows; otherwise rows belong to the gym.
        $model->gym_id = $this->gymId();
        $model->fill(array_intersect_key($data, array_flip([...$this->extraFields(), 'is_active', 'sort_order'])));
        $model->slug = $data['slug'] ?? $this->uniqueSlug(Translatable::slugSource($data['name']));
        $model->sort_order ??= (int) $class::query()->max('sort_order') + 1;
        $model->is_active ??= true;
        foreach (['name', 'description'] as $attr) {
            if (array_key_exists($attr, $data)) {
                Translatable::fill($model, $attr, $data[$attr]);
            }
        }
        $model->save();
        audit($this->auditPrefix().'.created', $model, [], [], ['slug' => $model->slug]);

        return $this->created(new LookupResource($model));
    }

    public function show(int $id): JsonResponse
    {
        return $this->success(new LookupResource($this->find($id)));
    }

    public function update(LookupRequest $request, int $id): JsonResponse
    {
        $model = $this->find($id);
        $this->ensureEditable($model);
        $data = $request->validated();
        $model->fill(array_intersect_key($data, array_flip([...$this->extraFields(), 'is_active', 'sort_order', 'slug'])));
        foreach (['name', 'description'] as $attr) {
            if (array_key_exists($attr, $data)) {
                Translatable::fill($model, $attr, $data[$attr]);
            }
        }
        $dirty = array_keys($model->getDirty());
        $model->save();
        if ($dirty) {
            audit($this->auditPrefix().'.updated', $model, ['fields' => $dirty]);
        }

        return $this->success(new LookupResource($model), __('api.updated'));
    }

    public function destroy(int $id): JsonResponse
    {
        $model = $this->find($id);
        $this->ensureEditable($model);
        $model->delete();
        audit($this->auditPrefix().'.deleted', $model);

        return $this->noContent();
    }

    public function restore(int $id): JsonResponse
    {
        $class = $this->model();
        $model = $class::onlyTrashed()->findOrFail($id);
        $this->ensureEditable($model);
        $model->restore();

        return $this->success(new LookupResource($model), __('admin.restored'));
    }

    public function reorder(ReorderRequest $request): JsonResponse
    {
        $class = $this->model();
        $ids = $request->validated('ids');
        $models = $class::query()->whereKey($ids)->get()->keyBy('id');
        abort_if($models->count() !== count($ids), 404);
        $models->each(fn ($m) => $this->ensureEditable($m));

        DB::transaction(function () use ($ids, $models) {
            foreach ($ids as $position => $id) {
                $models[$id]->forceFill(['sort_order' => $position + 1])->saveQuietly();
            }
        });

        return $this->success(['ids' => $ids], __('admin.reordered'));
    }

    protected function find(int $id): Model
    {
        $class = $this->model();

        return $class::query()->findOrFail($id);
    }

    protected function ensureEditable(Model $model): void
    {
        abort_unless($model->isEditableBy(auth()->user()), 403, __('admin.not_editable'));
    }

    protected function auditPrefix(): string
    {
        return (new ($this->model()))->getMorphClass();
    }

    private function uniqueSlug(string $base): string
    {
        $class = $this->model();
        $gymId = $this->gymId();
        $slug = $base;
        $i = 2;
        while ($class::withoutGymScope()->withTrashed()->where('slug', $slug)
            ->when($gymId, fn ($q) => $q->where('gym_id', $gymId), fn ($q) => $q->whereNull('gym_id'))->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
