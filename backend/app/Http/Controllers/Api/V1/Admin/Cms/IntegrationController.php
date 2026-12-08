<?php

namespace App\Http\Controllers\Api\V1\Admin\Cms;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\IntegrationRequest;
use App\Models\GymIntegration;
use App\Services\Integrations\IntegrationRegistry;
use Illuminate\Http\JsonResponse;

/** Admin → Integrations (permission integrations.manage). Credentials are write-only. */
class IntegrationController extends ApiController
{
    public function __construct(private IntegrationRegistry $registry)
    {
    }

    public function index(): JsonResponse
    {
        $rows = GymIntegration::query()->get()->keyBy('key');
        $data = collect($this->registry->catalogue())->keys()
            ->map(fn ($key) => $this->registry->present($key, $rows->get($key)))->values();

        return $this->success($data);
    }

    public function show(string $key): JsonResponse
    {
        abort_unless($this->registry->definition($key), 404);

        return $this->success($this->registry->present($key, $this->registry->find($key)));
    }

    public function update(IntegrationRequest $request, string $key): JsonResponse
    {
        abort_unless($this->registry->definition($key), 404);
        $row = $this->registry->configure($key, $request->validated());

        return $this->success($this->registry->present($key, $row), __('api.saved'));
    }

    public function test(string $key): JsonResponse
    {
        abort_unless($this->registry->definition($key), 404);
        $result = $this->registry->test($key);

        return $this->success($result + ['integration' => $this->registry->present($key, $this->registry->find($key))]);
    }

    public function disconnect(string $key): JsonResponse
    {
        abort_unless($this->registry->definition($key), 404);

        return $this->success($this->registry->present($key, $this->registry->disconnect($key)), __('api.updated'));
    }
}
