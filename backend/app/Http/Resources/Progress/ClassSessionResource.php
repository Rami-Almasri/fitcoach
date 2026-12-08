<?php

namespace App\Http\Resources\Progress;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClassSessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $class = $this->relationLoaded('gymClass') ? $this->gymClass : null;
        $capacity = $this->effectiveCapacity();
        $booked = (int) ($this->booked_count ?? 0);

        return [
            'id' => $this->id,
            'class_id' => $this->class_id,
            'class' => $class ? [
                'id' => $class->id, 'name' => $class->name, 'color' => $class->color, 'location' => $class->location,
                'coach' => $class->relationLoaded('coach') && $class->coach ? ['id' => $class->coach->id, 'name' => $class->coach->relationLoaded('user') ? $class->coach->user?->name : null] : null,
            ] : null,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'status' => $this->status,
            'capacity' => $capacity,
            'capacity_override' => $this->capacity,
            'booked_count' => $booked,
            'waitlist_count' => (int) ($this->waitlist_count ?? 0),
            'spots_left' => max(0, $capacity - $booked),
            'my_booking' => $this->when($this->relationLoaded('myBooking'), fn () => $this->getRelation('myBooking') ? [
                'id' => $this->getRelation('myBooking')->id, 'status' => $this->getRelation('myBooking')->status,
            ] : null),
        ];
    }
}
