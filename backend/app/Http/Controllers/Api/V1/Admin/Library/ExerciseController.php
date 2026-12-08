<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Library\ExerciseRequest;
use App\Http\Resources\Library\ExerciseDetailResource;
use App\Http\Resources\Library\ExerciseResource;
use App\Models\Exercise;
use App\Services\Exercises\ExerciseQuery;
use App\Services\Exercises\ExerciseService;
use App\Services\Exercises\LibrarySupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Admin → exercises. Permissions: exercises.view (list/show), exercises.create (store/duplicate),
 * exercises.update (update/relations/archive), exercises.delete (delete/restore).
 */
class ExerciseController extends ApiController
{
    public function __construct(
        private ExerciseService $service,
        private ExerciseQuery $query,
        private LibrarySupport $support,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        request()->attributes->set('library.flags', true);

        return $this->paginated($this->query->paginate($request, manager: true, adminList: true), ExerciseResource::class);
    }

    public function show(Request $request, string $exercise): JsonResponse
    {
        return $this->detail($request, $this->find($exercise));
    }

    public function store(ExerciseRequest $request): JsonResponse
    {
        $exercise = $this->service->create($request->validated(), $request->user(), $request->file('thumbnail'));

        return $this->detail($request, $exercise, 201);
    }

    public function update(ExerciseRequest $request): JsonResponse
    {
        $exercise = $this->service->update($request->target(), $request->validated(), $request->file('thumbnail'));

        return $this->detail($request, $exercise);
    }

    /** PUT /admin/exercises/{exercise}/relations {relations: [...]} — replaces all relations. */
    public function syncRelations(ExerciseRequest $request): JsonResponse
    {
        $exercise = $request->target();
        $this->service->syncPivots($exercise, ['relations' => $request->validated('relations') ?? []]);

        return $this->detail($request, $exercise);
    }

    public function destroy(Request $request, string $exercise): JsonResponse
    {
        $model = $this->find($exercise);
        $this->support->assertEditable($model, $request->user());
        $model->delete();

        return $this->noContent();
    }

    public function restore(Request $request, string $exercise): JsonResponse
    {
        $model = Exercise::onlyTrashed()->findOrFail($exercise);
        $this->support->assertEditable($model, $request->user());
        $model->restore();

        return $this->detail($request, $model);
    }

    public function archive(Request $request, string $exercise): JsonResponse
    {
        $model = $this->find($exercise);
        $this->support->assertEditable($model, $request->user());

        return $this->detail($request, $this->service->setStatus($model, 'archived'));
    }

    /** Un-archive: back to published (or ?status=draft). */
    public function unarchive(Request $request, string $exercise): JsonResponse
    {
        $model = $this->find($exercise);
        $this->support->assertEditable($model, $request->user());
        $status = $request->validate(['status' => ['sometimes', 'in:draft,published']])['status'] ?? 'published';

        return $this->detail($request, $this->service->setStatus($model, $status));
    }

    /** Copy a visible exercise (usually platform) into the current gym as an editable gym-owned row. */
    public function duplicate(Request $request, string $exercise): JsonResponse
    {
        $source = Exercise::findOrFail($exercise);
        $copy = $this->service->duplicate($source, $request->user(), app(\App\Support\Tenancy\TenantContext::class)->id());

        return $this->detail($request, $copy, 201);
    }

    private function find(string $id): Exercise
    {
        return Exercise::withTrashed()->findOrFail($id);
    }

    private function detail(Request $request, Exercise $exercise, int $status = 200): JsonResponse
    {
        request()->attributes->set('library.flags', true);
        request()->attributes->set('library.translations', true);
        $exercise = Exercise::withTrashed()->with(ExerciseService::detailRelations())->findOrFail($exercise->id);
        $resource = ExerciseDetailResource::make($exercise);

        return $status === 201 ? $this->created($resource) : $this->success($resource);
    }
}
