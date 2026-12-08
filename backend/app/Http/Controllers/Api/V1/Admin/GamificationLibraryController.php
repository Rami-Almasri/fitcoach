<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Shared CRUD for gamification library models (SharedLibrary: platform rows gym_id NULL + gym rows).
 * Gym admins create/edit only their own rows; platform rows are editable by super admins only.
 */
abstract class GamificationLibraryController extends ApiController
{
    /** @return class-string<Model> */
    abstract protected function model(): string;

    /** @return class-string<\Illuminate\Http\Resources\Json\JsonResource> */
    abstract protected function resource(): string;

    /** @return class-string<FormRequest> */
    abstract protected function request(): string;

    protected function listing(ListQuery $q): ListQuery
    {
        return $q->sorts(['created_at'], default: '-created_at');
    }

    protected function prepare(array $data, ?Model $model = null): array
    {
        return $data;
    }

    public function index(Request $request): JsonResponse
    {
        $model = $this->model();
        $q = $this->listing(ListQuery::for($model::query(), $request));

        return $this->paginated($q->paginate(), $this->resource());
    }

    public function show(int $id): JsonResponse
    {
        $model = $this->model();

        return $this->success($this->resource()::make($model::findOrFail($id)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->prepare(app($this->request())->validated());
        $model = $this->model();
        $data['gym_id'] = tenant()->id(); // NULL in platform mode (super admin) → platform row
        $row = $model::create($data);

        return $this->created($this->resource()::make($row->fresh()));
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $model = $this->model();
        $row = $model::findOrFail($id);
        abort_unless($row->isEditableBy($request->user()), 403);
        $row->update($this->prepare(app($this->request())->validated(), $row));

        return $this->success($this->resource()::make($row->fresh()), __('api.updated'));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $model = $this->model();
        $row = $model::findOrFail($id);
        abort_unless($row->isEditableBy($request->user()), 403);
        $row->delete();

        return $this->noContent();
    }
}
