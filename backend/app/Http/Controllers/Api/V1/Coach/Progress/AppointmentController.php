<?php

namespace App\Http\Controllers\Api\V1\Coach\Progress;

use App\Enums\AppointmentStatus;
use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Progress\AppointmentRequest;
use App\Http\Resources\Progress\AppointmentResource;
use App\Models\Appointment;
use App\Models\Coach;
use App\Models\Player;
use App\Models\User;
use App\Services\Progress\AppointmentService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Coach appointments (appointments.manage). Staff with players.view_all can manage any coach's calendar. */
class AppointmentController extends ApiController
{
    private const WITH = ['coach.user:id,name', 'player.user:id,name,avatar_path', 'type'];

    public function __construct(private AppointmentService $appointments)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for($this->scope($request->user())->with(self::WITH), $request)
            ->filters(['status' => 'in', 'player_id' => 'exact', 'coach_id' => 'exact', 'appointment_type_id' => 'exact', 'starts_at' => 'date_range'])
            ->sorts(['starts_at', 'created_at'], default: 'starts_at');

        return $this->paginated($q->paginate(), AppointmentResource::class);
    }

    public function show(Request $request, Appointment $appointment): JsonResponse
    {
        $this->ensure($request->user(), $appointment);

        return $this->success(new AppointmentResource($appointment->load(self::WITH)));
    }

    public function store(AppointmentRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();
        $data['coach_id'] = $this->resolveCoachId($user, $data['coach_id'] ?? null);
        if (! empty($data['player_id'])) {
            PlayerAccess::ensure($user, Player::findOrFail($data['player_id']));
        }
        $a = $this->appointments->create($data, $user, (bool) ($data['override_availability'] ?? false));

        return $this->created(new AppointmentResource($a->load(self::WITH)));
    }

    public function update(AppointmentRequest $request, Appointment $appointment): JsonResponse
    {
        $user = $request->user();
        $this->ensure($user, $appointment);
        $data = $request->validated();
        if (array_key_exists('coach_id', $data)) {
            $data['coach_id'] = $this->resolveCoachId($user, $data['coach_id']);
        }
        if (! empty($data['player_id'])) {
            PlayerAccess::ensure($user, Player::findOrFail($data['player_id']));
        }
        $a = $this->appointments->reschedule($appointment, $data, (bool) ($data['override_availability'] ?? false));

        return $this->success(new AppointmentResource($a->load(self::WITH)), __('api.updated'));
    }

    public function destroy(Request $request, Appointment $appointment): JsonResponse
    {
        $this->ensure($request->user(), $appointment);
        $appointment->delete();

        return $this->noContent();
    }

    /** Body: {status: confirmed|completed|cancelled|no_show, reason?} */
    public function status(Request $request, Appointment $appointment): JsonResponse
    {
        $this->ensure($request->user(), $appointment);
        $data = $request->validate([
            'status' => ['required', Rule::in(AppointmentStatus::values())],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
        $a = $this->appointments->transition($appointment, AppointmentStatus::from($data['status']), $data['reason'] ?? null, $request->user());

        return $this->success(new AppointmentResource($a->load(self::WITH)), __('api.updated'));
    }

    private function scope(User $user): Builder
    {
        PlayerAccess::loadRelation($user, 'coach', Coach::class);
        if ($user->is_super_admin || $user->can('players.view_all')) {
            return Appointment::query();
        }

        return Appointment::query()->where('coach_id', $user->coach?->id ?? 0);
    }

    private function ensure(User $user, Appointment $a): void
    {
        abort_unless($this->scope($user)->whereKey($a->id)->exists(), 404);
    }

    private function resolveCoachId(User $user, ?int $requested): int
    {
        PlayerAccess::loadRelation($user, 'coach', Coach::class);
        $broad = $user->is_super_admin || $user->can('players.view_all');
        if ($requested && ($broad || $requested === $user->coach?->id)) {
            return $requested;
        }
        if ($user->coach) {
            return $user->coach->id;
        }
        throw ValidationException::withMessages(['coach_id' => [__('progress.coach_required')]]);
    }
}
