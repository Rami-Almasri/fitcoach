<?php

namespace App\Http\Controllers\Api\V1\Admin\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Progress\ClassSessionResource;
use App\Models\ClassBooking;
use App\Models\ClassSession;
use App\Models\Coach;
use App\Models\GymClass;
use App\Rules\BelongsToTenant;
use App\Rules\Progress\Translatable;
use App\Services\Progress\ClassBookingService;
use App\Services\Progress\GymClock;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Admin gym classes (classes.manage + feature:classes). */
class GymClassController extends ApiController
{
    public function __construct(private ClassBookingService $bookings)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(GymClass::query()->with('coach.user:id,name')->withCount(['sessions' => fn ($q) => $q->where('starts_at', '>=', now())]), $request)
            ->search(['name', 'location'])
            ->filters(['is_active' => 'bool', 'coach_id' => 'exact'])
            ->sorts(['created_at', 'capacity'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn ($c) => $this->present($c)));

        return $this->paginated($page);
    }

    public function show(GymClass $class): JsonResponse
    {
        return $this->success($this->present($class->load('coach.user:id,name'), true));
    }

    public function store(Request $request): JsonResponse
    {
        $class = GymClass::create($request->validate($this->rules(true)));

        return $this->created($this->present($class->load('coach.user:id,name'), true));
    }

    public function update(Request $request, GymClass $class): JsonResponse
    {
        $class->fill($request->validate($this->rules(false)))->save();

        return $this->success($this->present($class->load('coach.user:id,name'), true), __('api.updated'));
    }

    public function destroy(GymClass $class): JsonResponse
    {
        $class->sessions()->where('starts_at', '>', now())->where('status', 'scheduled')->get()
            ->each(fn ($s) => $this->bookings->cancelSession($s));
        $class->delete();

        return $this->noContent();
    }

    public function sessions(Request $request, GymClass $class): JsonResponse
    {
        $q = ListQuery::for($class->sessions()->getQuery()->with('gymClass')
            ->withCount(['bookings as booked_count' => fn ($q) => $q->whereIn('status', ['booked', 'attended']),
                'bookings as waitlist_count' => fn ($q) => $q->where('status', 'waitlisted')]), $request)
            ->filters(['status' => 'exact', 'starts_at' => 'date_range'])
            ->sorts(['starts_at'], default: 'starts_at');

        return $this->paginated($q->paginate(), ClassSessionResource::class);
    }

    /** Single session: {starts_at (ISO), capacity?} */
    public function storeSession(Request $request, GymClass $class): JsonResponse
    {
        $data = $request->validate(['starts_at' => ['required', 'date'], 'capacity' => ['nullable', 'integer', 'between:1,1000']]);
        $start = \Carbon\CarbonImmutable::parse($data['starts_at'])->utc();
        $session = ClassSession::firstOrCreate(['class_id' => $class->id, 'starts_at' => $start], [
            'gym_id' => $class->gym_id, 'ends_at' => $start->addMinutes($class->duration_minutes), 'capacity' => $data['capacity'] ?? null, 'status' => 'scheduled',
        ]);

        return $this->created((new ClassSessionResource($session->load('gymClass')))->resolve($request));
    }

    /** Weekly pattern: {weekdays:[1,3], time:"18:00", weeks: 8, start_date?, capacity?} (gym-local time). */
    public function generate(Request $request, GymClass $class): JsonResponse
    {
        $data = $request->validate([
            'weekdays' => ['required', 'array', 'min:1', 'max:7'],
            'weekdays.*' => ['integer', 'between:0,6', 'distinct'],
            'time' => ['required', 'date_format:H:i'],
            'weeks' => ['required', 'integer', 'between:1,52'],
            'start_date' => ['nullable', 'date'],
            'capacity' => ['nullable', 'integer', 'between:1,1000'],
        ]);
        $result = $this->bookings->generate($class, array_map('intval', $data['weekdays']), $data['time'], (int) $data['weeks'],
            $data['start_date'] ?? GymClock::today()->toDateString(), $data['capacity'] ?? null);

        return $this->success($result, __('api.saved'));
    }

    /** {status: scheduled|cancelled, capacity?} — cancelling also cancels bookings. */
    public function updateSession(Request $request, ClassSession $session): JsonResponse
    {
        $data = $request->validate(['status' => ['sometimes', Rule::in(ClassSession::STATUSES)], 'capacity' => ['sometimes', 'nullable', 'integer', 'between:1,1000']]);
        if (($data['status'] ?? null) === 'cancelled') {
            $this->bookings->cancelSession($session);
        } else {
            $session->fill($data)->save();
        }

        return $this->success((new ClassSessionResource($session->load('gymClass')))->resolve($request), __('api.updated'));
    }

    public function bookings(Request $request, ClassSession $session): JsonResponse
    {
        $q = ListQuery::for(ClassBooking::query()->where('session_id', $session->id)->with('player.user:id,name,avatar_path'), $request)
            ->filters(['status' => 'in'])
            ->sorts(['booked_at', 'created_at'], default: 'booked_at');
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn ($b) => [
            'id' => $b->id, 'status' => $b->status, 'booked_at' => $b->booked_at?->toIso8601String(),
            'player' => $b->player ? ['id' => $b->player->id, 'name' => $b->player->user?->name, 'avatar_url' => $b->player->user?->avatar_url] : null,
        ]));

        return $this->paginated($page);
    }

    /** Attendance: {status: attended|no_show|booked} */
    public function updateBooking(Request $request, ClassBooking $booking): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['attended', 'no_show', 'booked'])]]);
        $booking->forceFill(['status' => $data['status']])->save();

        return $this->success(['id' => $booking->id, 'status' => $booking->status], __('api.updated'));
    }

    private function present(GymClass $c, bool $translations = false): array
    {
        return [
            'id' => $c->id, 'name' => $c->name, 'description' => $c->description, 'capacity' => $c->capacity,
            'location' => $c->location, 'duration_minutes' => $c->duration_minutes, 'color' => $c->color, 'is_active' => $c->is_active,
            'coach' => $c->relationLoaded('coach') && $c->coach ? ['id' => $c->coach->id, 'name' => $c->coach->user?->name] : null,
            'upcoming_sessions_count' => $c->sessions_count ?? null,
            'translations' => $translations ? ['name' => $c->getTranslations('name'), 'description' => $c->getTranslations('description')] : null,
            'created_at' => $c->created_at?->toIso8601String(),
        ];
    }

    private function rules(bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return [
            'name' => [$req, Translatable::make(120)],
            'description' => ['nullable', new Translatable(2000, false)],
            'coach_id' => ['nullable', 'integer', BelongsToTenant::for(Coach::class)],
            'capacity' => [$req, 'integer', 'between:1,1000'],
            'location' => ['nullable', 'string', 'max:255'],
            'duration_minutes' => [$req, 'integer', 'between:5,600'],
            'color' => ['nullable', 'string', 'max:16'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
