<?php

namespace App\Http\Controllers\Api\V1\Player\Progress;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\Progress\ClassSessionResource;
use App\Models\ClassBooking;
use App\Models\ClassSession;
use App\Services\Progress\ClassBookingService;
use App\Services\Progress\PlayerAccess;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClassController extends ApiController
{
    public function __construct(private ClassBookingService $bookings)
    {
    }

    /** Upcoming bookable sessions: ?filter[starts_at][from]=&filter[starts_at][to]=&filter[class_id]= */
    public function sessions(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $base = ClassSession::query()->where('status', 'scheduled')->where('starts_at', '>', now())
            ->whereHas('gymClass', fn ($q) => $q->where('is_active', true))
            ->with('gymClass.coach.user:id,name')
            ->withCount(['bookings as booked_count' => fn ($q) => $q->whereIn('status', ['booked', 'attended']),
                'bookings as waitlist_count' => fn ($q) => $q->where('status', 'waitlisted')]);
        $q = ListQuery::for($base, $request)
            ->filters(['class_id' => 'exact', 'starts_at' => 'date_range'])
            ->sorts(['starts_at'], default: 'starts_at');
        $page = $q->paginate();
        $mine = ClassBooking::where('player_id', $player->id)->whereIn('session_id', $page->getCollection()->pluck('id'))
            ->where('status', '!=', 'cancelled')->get()->keyBy('session_id');
        $page->getCollection()->each(fn ($s) => $s->setRelation('myBooking', $mine->get($s->id)));

        return $this->paginated($page, ClassSessionResource::class);
    }

    public function myBookings(Request $request): JsonResponse
    {
        $player = PlayerAccess::self($request->user());
        $q = ListQuery::for(ClassBooking::query()->where('player_id', $player->id)->with('session.gymClass'), $request)
            ->filters(['status' => 'in'])
            ->sorts(['booked_at', 'created_at'], default: '-booked_at');
        $page = $q->paginate();
        $page->setCollection($page->getCollection()->map(fn ($b) => $this->bookingArray($b, $request)));

        return $this->paginated($page);
    }

    public function book(Request $request, ClassSession $session): JsonResponse
    {
        $booking = $this->bookings->book($session, PlayerAccess::self($request->user()));

        return $this->created($this->bookingArray($booking->load('session.gymClass'), $request));
    }

    public function cancel(Request $request, ClassSession $session): JsonResponse
    {
        $booking = $this->bookings->cancel($session, PlayerAccess::self($request->user()));

        return $this->success($this->bookingArray($booking->load('session.gymClass'), $request), __('api.updated'));
    }

    private function bookingArray(ClassBooking $b, Request $request): array
    {
        return [
            'id' => $b->id,
            'status' => $b->status,
            'booked_at' => $b->booked_at?->toIso8601String(),
            'cancelled_at' => $b->cancelled_at?->toIso8601String(),
            'session' => $b->session ? (new ClassSessionResource($b->session))->resolve($request) : null,
        ];
    }
}
