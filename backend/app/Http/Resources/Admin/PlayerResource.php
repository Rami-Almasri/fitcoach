<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Player (eager load: user, coach.user, experienceLevel, primaryGoal) */
class PlayerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->user;
        $coach = $this->relationLoaded('coach') ? $this->coach : null;
        $level = $this->relationLoaded('experienceLevel') ? $this->experienceLevel : null;
        $goal = $this->relationLoaded('primaryGoal') ? $this->primaryGoal : null;

        return [
            'id' => $this->id,
            'gym_id' => $this->gym_id,
            'user_id' => $this->user_id,
            'name' => $user?->name,
            'first_name' => $user?->first_name,
            'last_name' => $user?->last_name,
            'email' => $user?->email,
            'phone' => $user?->phone,
            'avatar_url' => $user?->avatar_url,
            'user_status' => $user?->status,
            'status' => $this->status,
            'coach_id' => $this->coach_id,
            'coach' => $coach ? [
                'id' => $coach->id,
                'name' => $coach->relationLoaded('user') ? $coach->user?->name : null,
                'avatar_url' => $coach->relationLoaded('user') ? $coach->user?->avatar_url : null,
            ] : null,
            'experience_level_id' => $this->experience_level_id,
            'experience_level' => $level ? ['id' => $level->id, 'name' => $level->name, 'slug' => $level->slug] : null,
            'primary_goal_id' => $this->primary_goal_id,
            'primary_goal' => $goal ? ['id' => $goal->id, 'name' => $goal->name, 'slug' => $goal->slug, 'icon' => $goal->icon, 'color' => $goal->color] : null,
            'gender' => $this->gender,
            'date_of_birth' => $this->date_of_birth?->toDateString(),
            'age' => $this->date_of_birth?->age,
            'height_cm' => $this->height_cm,
            'weight_kg' => $this->weight_kg,
            'start_date' => $this->start_date?->toDateString(),
            'tags' => $this->tags ?? [],
            'last_activity_at' => $this->last_activity_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
