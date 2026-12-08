<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Enums\AppointmentStatus;
use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Progress\AppointmentResource;
use App\Models\Appointment;
use App\Models\AppointmentType;
use App\Rules\BelongsToTenant;
use App\Services\Progress\AppointmentService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AppointmentController extends ApiController
{
    private const WITH = ['coach.user:id,name', 'type'];

    public function __construct(private AppointmentService $appointments)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $base = Appointment::query()->where('player_id', $player->id)->with(self::WITH)
            ->when($request->query('scope') === 'upcoming', fn ($q) => $q->where('starts_at', '>=', now())->whereIn('status', AppointmentStatus::blocking()))
            ->when($request->query('scope') === 'past', fn ($q) => $q->where('starts_at', '<', now()));
        $q = ListQuery::for($base, $request)
            ->filters(['status' => 'in', 'starts_at' => 'date_range'])
            ->sorts(['starts_at'], default: $request->query('scope') === 'past' ? '-starts_at' : 'starts_at');

        return $this->paginated($q->paginate(), AppointmentResource::class);
    }

    public function show(Request $request, Appointment $appointment): JsonResponse
    {
        $this->own($request, $appointment);

        return $this->success(new AppointmentResource($appointment->load(self::WITH)));
    }

    /** Book with own coach (setting calendar.player_booking_enabled). Always within coach availability. */
    public function store(Request $request): JsonResponse
    {
        abort_unless((bool) settings()->get('calendar.player_booking_enabled', true), 403, __('progress.appointment_booking_disabled'));
        $player = PlayerAccess::self($request->user());
        $data = $request->validate([
            'appointment_type_id' => ['nullable', 'integer', BelongsToTenant::for(AppointmentType::class, fn ($q) => $q->where('is_active', true))],
            'starts_at' => ['required', 'date', 'after:now'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        if (! $player->coach_id) {
            throw ValidationException::withMessages(['coach_id' => [__('progress.appointment_no_coach')]]);
        }
        $a = $this->appointments->create($data + ['coach_id' => $player->coach_id, 'player_id' => $player->id], $request->user(), false, true);

        return $this->created(new AppointmentResource($a->load(self::WITH)));
    }

    public function cancel(Request $request, Appointment $appointment): JsonResponse
    {
        $this->own($request, $appointment);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:500']]);
        $cutoff = (int) settings()->get('calendar.player_cancel_cutoff_hours', 2);
        abort_if($appointment->starts_at->lt(now()->addHours($cutoff)), 422, __('progress.appointment_cancel_cutoff'));
        $a = $this->appointments->transition($appointment, AppointmentStatus::Cancelled, $data['reason'] ?? null, $request->user());

        return $this->success(new AppointmentResource($a->load(self::WITH)), __('api.updated'));
    }

    private function own(Request $request, Appointment $a): void
    {
        abort_unless($a->player_id === PlayerAccess::self($request->user())->id, 404);
    }
}
