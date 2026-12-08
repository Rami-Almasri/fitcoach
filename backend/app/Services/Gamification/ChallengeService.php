<?php

namespace App\Services\Gamification;

use App\Models\Challenge;
use App\Models\ChallengeParticipant;
use App\Models\Player;
use App\Services\Notifications\NotificationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Challenges: join/leave/invite, progress (auto metrics via MetricResolver within the challenge window,
 * or manual for metric "custom"), ranking and finalization with points rewards.
 */
class ChallengeService
{
    public const CUSTOM = 'custom';

    public function __construct(private MetricResolver $metrics, private PointsService $points, private NotificationService $notifications)
    {
    }

    public static function metrics(): array
    {
        return [...MetricResolver::METRICS, self::CUSTOM];
    }

    public function join(Challenge $challenge, Player $player): ChallengeParticipant
    {
        return DB::transaction(function () use ($challenge, $player) {
            $challenge = Challenge::whereKey($challenge->id)->lockForUpdate()->firstOrFail();
            if (! $challenge->isOpen()) {
                throw ValidationException::withMessages(['challenge' => [__('billing.gamification.challenge_closed')]]);
            }
            $existing = ChallengeParticipant::where('challenge_id', $challenge->id)->where('player_id', $player->id)->first();
            if ($existing?->joined_at) {
                throw ValidationException::withMessages(['challenge' => [__('billing.gamification.already_joined')]]);
            }
            if ($challenge->visibility === 'invite' && ! $existing) {
                throw ValidationException::withMessages(['challenge' => [__('billing.gamification.challenge_invite_only')]]);
            }
            if ($challenge->max_participants !== null
                && ChallengeParticipant::where('challenge_id', $challenge->id)->whereNotNull('joined_at')->count() >= $challenge->max_participants) {
                throw ValidationException::withMessages(['challenge' => [__('billing.gamification.challenge_full')]]);
            }

            $participant = $existing ?? new ChallengeParticipant(['challenge_id' => $challenge->id, 'player_id' => $player->id, 'gym_id' => $challenge->gym_id]);
            $participant->joined_at = now();
            $participant->save();

            $this->refresh($challenge);

            DB::afterCommit(function () use ($player, $challenge) {
                $player->loadMissing('user');
                if ($player->user) {
                    $this->notifications->notify($player->user, 'challenge.joined', [
                        'player_name' => $player->user->first_name,
                        'challenge_name' => $challenge->name,
                        'ends_at' => $challenge->ends_at?->toDateString(),
                    ], ['challenge_id' => $challenge->id]);
                }
            });

            return $participant->fresh();
        });
    }

    public function leave(Challenge $challenge, Player $player): void
    {
        $p = ChallengeParticipant::where('challenge_id', $challenge->id)->where('player_id', $player->id)->whereNotNull('joined_at')->first();
        if (! $p) {
            throw ValidationException::withMessages(['challenge' => [__('billing.gamification.not_joined')]]);
        }
        if ($p->completed_at || $challenge->status === 'completed') {
            throw ValidationException::withMessages(['challenge' => [__('billing.gamification.cannot_leave_completed')]]);
        }
        $p->delete();
        $this->rank($challenge);
    }

    /** Add invited players (invite-only challenges); they still have to join. */
    public function invite(Challenge $challenge, array $playerIds): int
    {
        $count = 0;
        foreach (array_unique($playerIds) as $id) {
            $p = ChallengeParticipant::firstOrCreate(
                ['challenge_id' => $challenge->id, 'player_id' => $id],
                ['gym_id' => $challenge->gym_id, 'invited_at' => now()]
            );
            $count += $p->wasRecentlyCreated ? 1 : 0;
        }

        return $count;
    }

    /** Manual progress for custom-metric challenges. */
    public function setProgress(Challenge $challenge, Player $player, float $value): ChallengeParticipant
    {
        if ($challenge->metric !== self::CUSTOM) {
            throw ValidationException::withMessages(['progress' => [__('billing.gamification.custom_only')]]);
        }
        $p = ChallengeParticipant::where('challenge_id', $challenge->id)->where('player_id', $player->id)->whereNotNull('joined_at')->firstOrFail();
        $p->progress = max(0, $value);
        if (! $p->completed_at && $p->progress >= (float) $challenge->target_value) {
            $p->completed_at = now();
        }
        $p->save();
        $this->rank($challenge);

        return $p->fresh();
    }

    /** Recompute auto-metric progress for all joined participants, then ranks. */
    public function refresh(Challenge $challenge): void
    {
        $participants = ChallengeParticipant::where('challenge_id', $challenge->id)->whereNotNull('joined_at')->get();
        if ($participants->isEmpty()) {
            return;
        }
        if ($challenge->metric !== self::CUSTOM && in_array($challenge->metric, MetricResolver::METRICS, true)) {
            $to = $challenge->ends_at && $challenge->ends_at->isPast() ? $challenge->ends_at : now();
            $values = $challenge->metric === 'streak_days'
                ? $participants->mapWithKeys(fn ($p) => [$p->player_id => $this->metrics->streak($p->player_id, $to)])->all()
                : $this->metrics->forPlayers($participants->pluck('player_id')->all(), $challenge->metric, $challenge->starts_at, $to);
            foreach ($participants as $p) {
                $p->progress = (float) ($values[$p->player_id] ?? 0);
                if (! $p->completed_at && (float) $p->progress >= (float) $challenge->target_value) {
                    $p->completed_at = now();
                }
                if ($p->isDirty()) {
                    $p->save();
                }
            }
        }
        $this->rank($challenge);
    }

    public function rank(Challenge $challenge): void
    {
        $rows = ChallengeParticipant::where('challenge_id', $challenge->id)->whereNotNull('joined_at')
            ->orderByDesc('progress')->orderByRaw('completed_at IS NULL')->orderBy('completed_at')->orderBy('joined_at')->get();
        $rank = 0;
        $prev = null;
        foreach ($rows as $i => $p) {
            $key = (string) $p->progress;
            if ($key !== $prev) {
                $rank = $i + 1;
                $prev = $key;
            }
            if ($p->rank !== $rank) {
                $p->forceFill(['rank' => $rank])->save();
            }
        }
    }

    /** Refresh active auto-metric challenges the player participates in (called after activity). */
    public function refreshForPlayer(Player $player): void
    {
        $ids = ChallengeParticipant::where('player_id', $player->id)->whereNotNull('joined_at')->whereNull('completed_at')->pluck('challenge_id');
        Challenge::whereIn('id', $ids)->where('status', 'active')->where('metric', '!=', self::CUSTOM)->get()
            ->each(fn (Challenge $c) => $this->refresh($c));
    }

    /** Close a challenge: final progress & ranks, reward completers (idempotent per player+challenge). */
    public function finalize(Challenge $challenge): Challenge
    {
        return DB::transaction(function () use ($challenge) {
            $challenge = Challenge::whereKey($challenge->id)->lockForUpdate()->firstOrFail();
            if ($challenge->finalized_at) {
                return $challenge;
            }
            $this->refresh($challenge);
            $challenge->forceFill(['status' => 'completed', 'finalized_at' => now()])->save();

            $completers = ChallengeParticipant::with('player')->where('challenge_id', $challenge->id)->whereNotNull('completed_at')->get();
            foreach ($completers as $p) {
                if (! $p->player) {
                    continue;
                }
                if ($challenge->points_reward > 0) {
                    $this->points->grant($p->player, $challenge->points_reward, $challenge->points_reward, 'challenge.completed', 'challenge', $challenge->id, 'Challenge reward');
                } else {
                    $this->points->award($p->player, 'challenge.completed', 'challenge', $challenge->id);
                }
            }

            return $challenge;
        });
    }
}
