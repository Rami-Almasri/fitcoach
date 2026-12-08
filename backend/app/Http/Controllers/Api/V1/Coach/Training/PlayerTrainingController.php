<?php

namespace App\Http\Controllers\Api\V1\Coach\Training;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Coach\Training\Concerns\ResolvesTrainingModels;
use App\Http\Controllers\Api\V1\Player\Training\Concerns\ListsWorkoutLogs;
use App\Http\Resources\Training\WorkoutLogResource;
use App\Models\Exercise;
use App\Models\Player;
use App\Models\WorkoutLog;
use App\Services\Training\ComplianceService;
use App\Services\Training\ExerciseHistoryService;
use App\Services\Training\TrainingPresenter;
use App\Services\Training\TrainingVolumeService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Coach read access to a player's training data. */
class PlayerTrainingController extends ApiController
{
    use ListsWorkoutLogs, ResolvesTrainingModels;

    public function overview(Request $request, int $player, TrainingPresenter $presenter): JsonResponse
    {
        return $this->success($presenter->overview($this->coachPlayer($request->user(), $player)));
    }

    public function logs(Request $request, int $player): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);

        return $this->paginated($this->logListQuery($model, $request)->paginate(), WorkoutLogResource::class);
    }

    public function log(Request $request, int $player, int $log): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);
        $row = WorkoutLog::where('player_id', $model->id)->with(WorkoutLogResource::detailRelations())->findOrFail($log);

        return $this->success(new WorkoutLogResource($row));
    }

    public function exerciseHistory(Request $request, int $player, int $exercise, ExerciseHistoryService $history): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);
        $ex = Exercise::withTrashed()->findOrFail($exercise);

        return $this->success($history->history($model, $ex, (int) $request->query('per_page', 20)));
    }

    public function volume(Request $request, int $player, TrainingVolumeService $volume): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);

        return $this->success($this->volumePayload($request, $model, $volume));
    }

    public function compliance(Request $request, int $player, ComplianceService $compliance): JsonResponse
    {
        $model = $this->coachPlayer($request->user(), $player);
        [$from, $to, $granularity] = $this->complianceRange($request, $model);

        return $this->success($compliance->forPlayer($model, $from, $to) + ['series' => $compliance->series($model, $from, $to, $granularity)]);
    }

    /** Aggregate compliance across the coach's accessible players. */
    public function roster(Request $request, ComplianceService $compliance): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        $to = $data['to'] ?? CarbonImmutable::now(app(\App\Services\Training\TrainingClock::class)->gymTimezone(tenant()->id()))->toDateString();
        $from = $data['from'] ?? CarbonImmutable::parse($to)->subDays(29)->toDateString();
        $user = $request->user();
        $players = Player::accessibleBy($user)->where('user_id', '!=', $user->id)->where('status', 'active')
            ->with('user:id,name')->limit(500)->get();
        if (! $user->is_super_admin && ! $user->can('players.view_all')) {
            $players = $players->filter(fn ($p) => $p->coach_id && $p->coach_id === $user->coach?->id)->values();
        }

        return $this->success($compliance->forPlayers($players, $from, $to));
    }

    public function volumePayload(Request $request, Player $player, TrainingVolumeService $volume): array
    {
        $data = $request->validate([
            'period' => ['nullable', 'in:day,week,month'],
            'group' => ['nullable', 'in:exercise,muscle'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'program_assignment_id' => ['nullable', 'integer'],
            'phase_id' => ['nullable', 'integer'],
        ]);
        if (! empty($data['program_assignment_id']) && ! empty($data['phase_id'])) {
            $assignment = \App\Models\ProgramAssignment::where('player_id', $player->id)->findOrFail($data['program_assignment_id']);
            $phase = \App\Models\ProgramPhase::where('program_id', $assignment->program_id)->findOrFail($data['phase_id']);
            [$from, $to] = $volume->phaseRange($assignment, $phase);
        } else {
            [$from, $to] = $volume->periodRange($player, $data['period'] ?? 'week', $data['from'] ?? null, $data['to'] ?? null);
        }
        if ($from->diffInDays($to) > 400) {
            $from = $to->subDays(400);
        }

        return $volume->summary($player, $from, $to, $data['group'] ?? 'exercise') + ['period' => $data['period'] ?? 'week'];
    }

    public function complianceRange(Request $request, Player $player): array
    {
        $data = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'granularity' => ['nullable', 'in:day,week,month'],
        ]);
        $to = $data['to'] ?? app(\App\Services\Training\TrainingClock::class)->today($player);
        $from = $data['from'] ?? CarbonImmutable::parse($to)->subDays(29)->toDateString();

        return [$from, $to, $data['granularity'] ?? 'week'];
    }
}
