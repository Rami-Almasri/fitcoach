<?php

namespace App\Services\Gamification;

use App\Http\Resources\Billing\PlayerSummary;
use App\Models\Challenge;
use App\Models\ChallengeParticipant;
use App\Models\Player;
use Illuminate\Validation\ValidationException;

/**
 * Leaderboards: only players who opted in (players.preferences.leaderboard_opt_in, default from
 * setting gamification.leaderboard_opt_in_default). Names are shown as "First L." for privacy.
 */
class LeaderboardService
{
    public const METRICS = [
        'points' => 'points_total',
        'xp' => 'xp_total',
        'workouts' => 'workouts_completed',
        'prs' => 'prs_total',
        'streak' => 'streak_days',
    ];

    public function __construct(private MetricResolver $metrics)
    {
    }

    public static function optedIn(Player $player): bool
    {
        $prefs = $player->preferences ?? [];
        if (array_key_exists('leaderboard_opt_in', $prefs)) {
            return (bool) $prefs['leaderboard_opt_in'];
        }

        return (bool) settings()->get('gamification.leaderboard_opt_in_default', false, (int) $player->gym_id);
    }

    /** @return array{metric:string, period:string, entries:array, me:array|null} */
    public function board(string $metric, string $period, int $limit = 20, ?Player $viewer = null): array
    {
        $players = Player::with('user:id,first_name,last_name,avatar_path')
            ->whereIn('status', ['active', 'paused'])
            ->get(['id', 'gym_id', 'user_id', 'preferences'])
            ->filter(fn (Player $p) => self::optedIn($p))
            ->keyBy('id');

        if (str_starts_with($metric, 'challenge:')) {
            $challengeId = (int) substr($metric, 10);
            $challenge = Challenge::find($challengeId);
            if (! $challenge) {
                throw ValidationException::withMessages(['metric' => [__('billing.gamification.invalid_metric')]]);
            }
            $values = ChallengeParticipant::where('challenge_id', $challenge->id)->whereNotNull('joined_at')
                ->whereIn('player_id', $players->keys())->pluck('progress', 'player_id')->map(fn ($v) => (float) $v)->all();
            $period = 'challenge';
        } else {
            $key = self::METRICS[$metric] ?? null;
            if (! $key) {
                throw ValidationException::withMessages(['metric' => [__('billing.gamification.invalid_metric')]]);
            }
            $values = $this->metrics->forPlayers($players->keys()->all(), $key, MetricResolver::periodStart($period));
        }

        arsort($values);
        $entries = [];
        $rank = 0;
        $prev = null;
        $i = 0;
        foreach ($values as $playerId => $value) {
            $i++;
            if ($value !== $prev) {
                $rank = $i;
                $prev = $value;
            }
            $p = $players->get($playerId);
            if (! $p || $value <= 0) {
                continue;
            }
            $entries[] = [
                'rank' => $rank,
                'player_id' => (int) $playerId,
                'display_name' => PlayerSummary::displayName($p->user?->first_name, $p->user?->last_name),
                'avatar_url' => $p->user?->avatar_url,
                'value' => round($value, 2),
                'is_me' => $viewer && $viewer->id === (int) $playerId,
            ];
        }

        $me = $viewer ? (collect($entries)->firstWhere('player_id', $viewer->id) ?? null) : null;

        return [
            'metric' => $metric,
            'period' => $period,
            'total_participants' => count($entries),
            'entries' => array_slice($entries, 0, $limit),
            'me' => $me,
            'viewer_opted_in' => $viewer ? self::optedIn($viewer) : null,
        ];
    }
}
