<?php

namespace App\Http\Controllers\Api\V1\Player\Training\Concerns;

use App\Models\Player;
use App\Models\WorkoutLog;
use App\Support\Listing\ListQuery;
use Illuminate\Http\Request;

/** Shared workout-log history listing (player self-service and coach views). */
trait ListsWorkoutLogs
{
    protected function logListQuery(Player $player, Request $request): ListQuery
    {
        $query = WorkoutLog::where('workout_logs.player_id', $player->id)->with('workout:id,name');

        return ListQuery::for($query, $request)
            ->filters([
                'status' => 'in',
                'completed_at' => 'date_range',
                'started_at' => 'date_range',
                'exercise_id' => fn ($q, $v) => $q->whereHas('exerciseLogs', fn ($e) => $e->whereIn('exercise_id', (array) $v)),
                'muscle_id' => fn ($q, $v) => $q->whereHas('exerciseLogs', fn ($e) => $e->whereIn('exercise_id',
                    fn ($s) => $s->select('exercise_id')->from('exercise_muscle')->whereIn('muscle_group_id', (array) $v)->where('role', 'primary'))),
                'program_assignment_id' => fn ($q, $v) => $q->whereHas('scheduledWorkout', fn ($s) => $s->where('program_assignment_id', $v)),
            ])
            ->sorts(['started_at', 'completed_at', 'total_volume_kg', 'duration_seconds', 'created_at'], default: '-started_at');
    }
}
