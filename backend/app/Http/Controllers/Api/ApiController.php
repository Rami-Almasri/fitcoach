<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;

abstract class ApiController extends Controller
{
    protected function success(mixed $data = null, ?string $message = null, int $status = 200, array $extra = []): JsonResponse
    {
        if ($data instanceof JsonResource) {
            $data = $data->resolve(request());
        }

        return response()->json(array_merge(['success' => true, 'message' => $message, 'data' => $data], $extra), $status);
    }

    protected function created(mixed $data = null, ?string $message = null): JsonResponse
    {
        return $this->success($data, $message ?? __('api.created'), 201);
    }

    protected function noContent(?string $message = null): JsonResponse
    {
        return $this->success(null, $message ?? __('api.deleted'));
    }

    /**
     * @param  class-string<JsonResource>|null  $resource
     */
    protected function paginated(LengthAwarePaginator $paginator, ?string $resource = null, array $extraMeta = []): JsonResponse
    {
        $items = $resource
            ? $resource::collection($paginator->getCollection())->resolve(request())
            : $paginator->items();

        return response()->json([
            'success' => true,
            'message' => null,
            'data' => $items,
            'meta' => array_merge([
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ], $extraMeta),
        ]);
    }

    protected function error(string $message, int $status = 400, array $errors = []): JsonResponse
    {
        return response()->json(['success' => false, 'message' => $message, 'errors' => (object) $errors], $status);
    }
}
