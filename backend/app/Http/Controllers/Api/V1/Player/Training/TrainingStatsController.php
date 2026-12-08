<?php

namespace App\Http\Controllers\Api\V1\Player\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\PlayerTrainingController;
use App\Http\Controllers\Api\V1\Player\Training\Concerns\ResolvesSelfPlayer;
use App\Http\Resources\Training\PersonalRecordResource;
use App\Models\Exercise;
use App\Models\PersonalRecord;
use App\Services\Training\ComplianceService;
use App\Services\Training\ExerciseHistoryService;
use App\Services\Training\MuscleRecoveryService;
use App\Services\Training\PersonalRecordService;
use App\Services\Training\TrainingPresenter;
use App\Services\Training\TrainingVolumeService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Player analytics: exercise history, PRs, volume, summary, compliance, muscle recovery estimate. */
class TrainingStatsController extends ApiController
{
    use ResolvesSelfPlayer;

    public function exerciseHistory(Request $request, int $exercise, ExerciseHistoryService $history): JsonResponse
    {
        $ex = Exercise::withTrashed()->findOrFail($exercise);

        return $this->success($history->history($this->me($request), $ex, (int) $request->query('per_page', 20)));
    }

    /** ?current=1 → only the current best per exercise/type; otherwise paginated PR log. */
    public function personalRecords(Request $request, PersonalRecordService $records): JsonResponse
    {
        $player = $this->me($request);
        if ($request->boolean('current')) {
            $exerciseId = $request->integer('exercise_id') ?: null;

            return $this->success(PersonalRecordResource::collection($records->currentBests($player->id, $exerciseId)->take(200))->resolve($request));
        }
        $list = ListQuery::for(PersonalRecord::where('player_id', $player->id)->with('exercise:id,name,slug,tracking_type'), $request)
            ->filters(['exercise_id' => 'exact', 'type' => 'in', 'achieved_at' => 'date_range'])
            ->sorts(['achieved_at', 'value'], default: '-achieved_at');

        return $this->paginated($list->paginate(), PersonalRecordResource::class);
    }

    public function volume(Request $request, TrainingVolumeService $volume): JsonResponse
    {
        return $this->success(app(PlayerTrainingController::class)->volumePayload($request, $this->me($request), $volume));
    }

    public function summary(Request $request, TrainingPresenter $presenter): JsonResponse
    {
        return $this->success($presenter->summary($this->me($request)));
    }

    public function compliance(Request $request, ComplianceService $compliance): JsonResponse
    {
        $player = $this->me($request);
        [$from, $to, $granularity] = app(PlayerTrainingController::class)->complianceRange($request, $player);

        return $this->success($compliance->forPlayer($player, $from, $to) + ['series' => $compliance->series($player, $from, $to, $granularity)]);
    }

    public function recovery(Request $request, MuscleRecoveryService $recovery): JsonResponse
    {
        return $this->success($recovery->forPlayer($this->me($request)));
    }
}
