<?php

namespace App\Services\Gamification;

use App\Models\Level;
use Illuminate\Support\Collection;

/**
 * Level from total XP using the `levels` table (gym's own levels if it defined any, else platform levels).
 * Fallback without any level rows: level = floor(xp / gamification.xp_per_level) + 1.
 */
class LevelService
{
    public function levels(int $gymId): Collection
    {
        $own = Level::withoutGymScope()->where('gym_id', $gymId)->orderBy('min_xp')->get();

        return $own->isNotEmpty() ? $own : Level::withoutGymScope()->whereNull('gym_id')->orderBy('min_xp')->get();
    }

    /** @return array{current: array, next: array|null, progress: array} */
    public function forXp(int $xp, int $gymId): array
    {
        $levels = $this->levels($gymId);

        if ($levels->isEmpty()) {
            $per = max(1, (int) settings()->get('gamification.xp_per_level', 500, $gymId));
            $number = intdiv(max(0, $xp), $per) + 1;
            $currentMin = ($number - 1) * $per;
            $nextMin = $number * $per;

            return [
                'current' => ['id' => null, 'number' => $number, 'name' => (string) $number, 'min_xp' => $currentMin, 'icon' => null, 'color' => null],
                'next' => ['id' => null, 'number' => $number + 1, 'name' => (string) ($number + 1), 'min_xp' => $nextMin, 'icon' => null, 'color' => null],
                'progress' => $this->progress($xp, $currentMin, $nextMin),
            ];
        }

        $current = $levels->filter(fn ($l) => $l->min_xp <= $xp)->last() ?? $levels->first();
        $next = $levels->first(fn ($l) => $l->min_xp > $xp);

        return [
            'current' => $this->present($current),
            'next' => $next ? $this->present($next) : null,
            'progress' => $next ? $this->progress($xp, $current->min_xp, $next->min_xp) : ['xp_into_level' => $xp - $current->min_xp, 'xp_needed' => 0, 'percent' => 100],
        ];
    }

    private function progress(int $xp, int $from, int $to): array
    {
        $span = max(1, $to - $from);

        return [
            'xp_into_level' => max(0, $xp - $from),
            'xp_needed' => max(0, $to - $xp),
            'percent' => (int) min(100, floor(max(0, $xp - $from) / $span * 100)),
        ];
    }

    private function present(Level $level): array
    {
        return ['id' => $level->id, 'number' => $level->number, 'name' => $level->name, 'min_xp' => $level->min_xp, 'icon' => $level->icon, 'color' => $level->color];
    }
}
