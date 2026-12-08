<?php

namespace App\Http\Controllers\Api\V1\Admin\Library;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Library\ExerciseMediaRequest;
use App\Http\Requests\Library\ReorderRequest;
use App\Http\Resources\Library\ExerciseMediaResource;
use App\Models\Exercise;
use App\Models\ExerciseMedia;
use App\Services\Exercises\ExerciseService;
use App\Services\Exercises\LibrarySupport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Admin → /admin/exercises/{exercise}/media (exercises.view to list, exercises.update to change). */
class ExerciseMediaController extends ApiController
{
    public function __construct(private ExerciseService $service, private LibrarySupport $support)
    {
    }

    public function index(Request $request, string $exercise): JsonResponse
    {
        $model = Exercise::withTrashed()->findOrFail($exercise);
        request()->attributes->set('library.translations', true);
        $items = ExerciseMedia::where('exercise_id', $model->id)->with('media')->orderBy('sort_order')->orderBy('id')->limit(200)->get();

        return $this->success(ExerciseMediaResource::collection($items)->resolve($request));
    }

    public function store(ExerciseMediaRequest $request): JsonResponse
    {
        $item = $this->service->addMedia($request->target(), $request->validated(), $request->file('file'));
        request()->attributes->set('library.translations', true);

        return $this->created(ExerciseMediaResource::make($item));
    }

    public function update(ExerciseMediaRequest $request): JsonResponse
    {
        $exercise = $request->target();
        $item = $this->item($exercise, $request->route('media'));
        $item = $this->service->updateMedia($item, $exercise, $request->validated(), $request->file('file'));
        request()->attributes->set('library.translations', true);

        return $this->success(ExerciseMediaResource::make($item));
    }

    public function destroy(Request $request, string $exercise, string $media): JsonResponse
    {
        $model = Exercise::withTrashed()->findOrFail($exercise);
        $this->support->assertEditable($model, $request->user());
        $this->service->deleteMedia($this->item($model, $media));

        return $this->noContent();
    }

    public function reorder(ReorderRequest $request, string $exercise): JsonResponse
    {
        $model = Exercise::withTrashed()->findOrFail($exercise);
        $this->support->assertEditable($model, $request->user());
        $this->service->reorderMedia($model, $request->validated('ids'));

        return $this->success(null, __('api.updated'));
    }

    private function item(Exercise $exercise, mixed $id): ExerciseMedia
    {
        return ExerciseMedia::where('exercise_id', $exercise->id)->findOrFail($id);
    }
}
