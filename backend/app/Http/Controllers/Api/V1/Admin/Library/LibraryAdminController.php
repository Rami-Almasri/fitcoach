<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Library\LibraryFormRequest;
use App\Http\Requests\Library\ReorderRequest;
use App\Services\Exercises\ExerciseLibraryCache;
use App\Services\Exercises\LibrarySupport;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Generic admin CRUD for shared-library lookup models. Lists show platform + own-gym rows with
 * is_global / can_edit flags; writes are restricted to rows the user may edit (FormRequest::authorize → 403).
 */
abstract class LibraryAdminController extends ApiController
{
    public function __construct(protected LibrarySupport $support, protected ExerciseLibraryCache $cache)
    {
    }

    /** @return class-string<Model> */
    abstract protected function modelClass(Request $request): string;

    /** @return class-string<\Illuminate\Http\Resources\Json\JsonResource> */
    abstract protected function resourceClass(): string;

    /** @return class-string<LibraryFormRequest> */
    abstract protected function requestClass(): string;

    abstract protected function imageFolder(): ?string;

    protected function translatable(): array
    {
        return ['name', 'description'];
    }

    /** Plain (non-translatable) fields copied from validated input. */
    abstract protected function scalarFields(): array;

    protected function with(): array
    {
        return [];
    }

    protected function filters(): array
    {
        return ['is_active' => 'bool'];
    }

    protected function imageColumn(): ?string
    {
        return null;
    }

    /** Hook for pivots after save. */
    protected function afterSave(Model $model, array $data): void
    {
    }

    public function index(Request $request): JsonResponse
    {
        $class = $this->modelClass($request);
        $query = $class::query()->with($this->with());
        $this->support->applyPlatformDefault($query, $request->input('filter.gym_id'));
        LibrarySupport::searchJson($query, $request->query('search'));
        $global = $request->input('filter.is_global');
        if ($global !== null && $global !== '') {
            filter_var($global, FILTER_VALIDATE_BOOLEAN) ? $query->whereNull('gym_id') : $query->whereNotNull('gym_id');
        }

        $list = ListQuery::for($query, $request)
            ->filters($this->filters())
            ->sorts([
                'sort_order', 'created_at',
                'name' => fn (Builder $q, string $dir) => LibrarySupport::orderByTranslation($q, 'name', $dir),
            ], default: 'sort_order')
            ->withTrashed($this->softDeletes($class) && $request->boolean('trashed'));

        request()->attributes->set('library.flags', true);

        return $this->paginated($list->paginate(), $this->resourceClass());
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $model = $this->find($request, $id);

        return $this->respond($request, $model->load($this->with()));
    }

    public function store(Request $request): JsonResponse
    {
        /** @var LibraryFormRequest $form */
        $form = app($this->requestClass());
        $data = $form->validated();
        $class = $this->modelClass($request);

        $model = DB::transaction(function () use ($class, $data, $request) {
            $model = new $class;
            $gymId = $this->support->targetGymId();
            $model->gym_id = $gymId;
            $model->slug = $this->support->uniqueSlug($class, $this->support->slugSource($data['name'] ?? ''), $gymId, null, $data['slug'] ?? null);
            $this->fill($model, $data, $request);
            $model->save();
            $this->afterSave($model, $data);

            return $model;
        });

        return $this->respond($request, $model->load($this->with()), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        /** @var LibraryFormRequest $form */
        $form = app($this->requestClass());
        $data = $form->validated();
        $model = $form->target();

        DB::transaction(function () use ($model, $data, $request) {
            if (! empty($data['slug']) && $data['slug'] !== $model->slug) {
                $model->slug = $this->support->uniqueSlug(get_class($model), '', $model->gym_id, $model->id, $data['slug']);
            }
            $this->fill($model, $data, $request);
            $model->save();
            $this->afterSave($model, $data);
        });

        return $this->respond($request, $model->fresh()->load($this->with()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $model = $this->find($request, $id);
        $this->support->assertEditable($model, $request->user());
        $model->delete();

        return $this->noContent();
    }

    public function restore(Request $request, string $id): JsonResponse
    {
        $class = $this->modelClass($request);
        abort_unless($this->softDeletes($class), 404);
        $model = $class::onlyTrashed()->findOrFail($id);
        $this->support->assertEditable($model, $request->user());
        $model->restore();

        return $this->respond($request, $model->load($this->with()));
    }

    public function reorder(ReorderRequest $request): JsonResponse
    {
        $class = $this->modelClass($request);
        $rows = $class::query()->whereKey($request->validated('ids'))->get()->keyBy('id');
        DB::transaction(function () use ($request, $rows) {
            foreach (array_values($request->validated('ids')) as $i => $id) {
                $row = $rows->get($id);
                if ($row && $row->isEditableBy($request->user())) {
                    $row->sort_order = $i;
                    $row->saveQuietly();
                }
            }
        });
        $this->cache->bump($this->support->targetGymId());

        return $this->success(null, __('api.updated'));
    }

    protected function fill(Model $model, array $data, Request $request): void
    {
        foreach ($this->scalarFields() as $field) {
            if (array_key_exists($field, $data)) {
                $model->{$field} = $data[$field];
            }
        }
        $this->support->applyTranslations($model, $data, $this->translatable());

        if (($column = $this->imageColumn()) && ($folder = $this->imageFolder())) {
            if ($request->hasFile('image')) {
                $this->support->deleteImage($model->{$column});
                $model->{$column} = $this->support->storeImage($request->file('image'), $model->gym_id, $folder);
            } elseif (! empty($data['remove_image'])) {
                $this->support->deleteImage($model->{$column});
                $model->{$column} = null;
            }
        }
    }

    protected function find(Request $request, string $id): Model
    {
        $class = $this->modelClass($request);
        $query = $class::query();
        if ($this->softDeletes($class)) {
            $query->withTrashed();
        }

        return $query->findOrFail($id);
    }

    protected function respond(Request $request, Model $model, int $status = 200): JsonResponse
    {
        request()->attributes->set('library.flags', true);
        request()->attributes->set('library.translations', true);
        $resource = $this->resourceClass();

        return $status === 201
            ? $this->created($resource::make($model))
            : $this->success($resource::make($model));
    }

    protected function softDeletes(string $class): bool
    {
        return in_array(SoftDeletes::class, class_uses_recursive($class), true);
    }
}
