<?php

namespace App\Http\Controllers\Api\V1\Shared\Progress;

use App\Http\Requests\Progress\MeasurementRequest;
use App\Http\Resources\Progress\PlayerMeasurementResource;
use App\Models\Player;
use App\Models\PlayerMeasurement;
use App\Services\Progress\MeasurementService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Shared measurement endpoint logic for the player and coach portals (player already authorized). */
trait MeasurementEndpoints
{
    protected function listFor(Request $request, Player $player): JsonResponse
    {
        $q = ListQuery::for(PlayerMeasurement::query()->where('player_id', $player->id)->with(['type', 'recorder:id,name']), $request)
            ->filters(['measurement_type_id' => 'exact', 'measured_at' => 'date_range'])
            ->sorts(['measured_at', 'created_at', 'value'], default: '-measured_at');

        return $this->paginated($q->paginate(), PlayerMeasurementResource::class);
    }

    protected function storeFor(MeasurementRequest $request, Player $player): JsonResponse
    {
        $m = app(MeasurementService::class)->record($player, $request->validated(), $request->user());

        return $this->created(new PlayerMeasurementResource($m));
    }

    protected function updateFor(MeasurementRequest $request, Player $player, PlayerMeasurement $measurement): JsonResponse
    {
        abort_unless($measurement->player_id === $player->id, 404);
        $m = app(MeasurementService::class)->update($measurement->load('type'), $request->validated());

        return $this->success(new PlayerMeasurementResource($m), __('api.updated'));
    }

    protected function destroyFor(Player $player, PlayerMeasurement $measurement): JsonResponse
    {
        abort_unless($measurement->player_id === $player->id, 404);
        app(MeasurementService::class)->delete($measurement);

        return $this->noContent();
    }

    protected function summaryFor(Player $player): JsonResponse
    {
        return $this->success(app(MeasurementService::class)->summary($player));
    }

    protected function seriesFor(Request $request, Player $player): JsonResponse
    {
        $data = $request->validate([
            'type_ids' => ['required', 'array', 'min:1', 'max:12'],
            'type_ids.*' => ['integer'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        return $this->success(app(MeasurementService::class)->series($player, $data['type_ids'], $data['from'] ?? null, $data['to'] ?? null));
    }
}
