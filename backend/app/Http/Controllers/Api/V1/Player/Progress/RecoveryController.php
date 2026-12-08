<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Controllers\Api\V1\Shared\Progress\RecoveryEndpoints;
use App\Models\DailyMetric;
use App\Models\RecoveryLog;
use App\Services\Progress\GymClock;
use App\Services\Progress\PlayerAccess;
use App\Services\Progress\ReadinessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RecoveryController extends ApiController
{
    use RecoveryEndpoints;

    public function __construct(private ReadinessService $readiness)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->recoveryList($request, PlayerAccess::self($request->user()));
    }

    public function today(Request $request): JsonResponse
    {
        return $this->success($this->readiness->today(PlayerAccess::self($request->user())));
    }

    public function trend(Request $request): JsonResponse
    {
        return $this->recoveryTrend($request, PlayerAccess::self($request->user()));
    }

    /** Upsert by log_date (default today). */
    public function store(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $data = $request->validate($this->rules() + ['log_date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.GymClock::today()->addDay()->toDateString()]]);
        $date = $data['log_date'] ?? GymClock::today()->toDateString();
        unset($data['log_date']);
        $log = RecoveryLog::where('player_id', $player->id)->whereDate('log_date', $date)->first()
            ?? new RecoveryLog(['gym_id' => $player->gym_id, 'player_id' => $player->id, 'log_date' => $date]);
        $created = ! $log->exists;
        $log->fill($data)->save();

        return $created ? $this->created($this->readiness->present($log)) : $this->success($this->readiness->present($log), __('api.saved'));
    }

    public function update(Request $request, RecoveryLog $recoveryLog): JsonResponse
    {
        $this->own($request, $recoveryLog);
        $recoveryLog->fill($request->validate($this->rules()))->save();

        return $this->success($this->readiness->present($recoveryLog), __('api.updated'));
    }

    public function destroy(Request $request, RecoveryLog $recoveryLog): JsonResponse
    {
        $this->own($request, $recoveryLog);
        $recoveryLog->delete();

        return $this->noContent();
    }

    public function metrics(Request $request): JsonResponse
    {
        return $this->metricsList($request, PlayerAccess::self($request->user()));
    }

    /** Manual entry (steps, sleep_minutes, ...): upsert player+date+metric with source=manual. */
    public function storeMetric(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $data = $request->validate([
            'metric' => ['required', Rule::in(DailyMetric::METRICS)],
            'value' => ['required', 'numeric', 'min:0', 'max:10000000'],
            'date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.GymClock::today()->addDay()->toDateString()],
        ]);
        $date = $data['date'] ?? GymClock::today()->toDateString();
        $metric = DailyMetric::where('player_id', $player->id)->whereDate('date', $date)->where('metric', $data['metric'])->where('source', 'manual')->first()
            ?? new DailyMetric(['gym_id' => $player->gym_id, 'player_id' => $player->id, 'date' => $date, 'metric' => $data['metric'], 'source' => 'manual']);
        $metric->value = $data['value'];
        $metric->save();

        return $this->success([
            'id' => $metric->id, 'date' => $metric->date->toDateString(), 'metric' => $metric->metric, 'value' => $metric->value, 'source' => $metric->source,
        ], __('api.saved'));
    }

    private function rules(): array
    {
        $scale = ['nullable', 'integer', 'between:1,5'];

        return [
            'sleep_hours' => ['nullable', 'numeric', 'between:0,24'],
            'sleep_quality' => $scale, 'soreness' => $scale, 'fatigue' => $scale, 'stress' => $scale, 'mood' => $scale,
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    private function own(Request $request, RecoveryLog $log): void
    {
        abort_unless($log->player_id === PlayerAccess::self($request->user())->id, 404);
    }
}
