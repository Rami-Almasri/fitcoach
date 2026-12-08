<?php

namespace App\Services\Admin;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Models\Role;
use App\Models\User;
use App\Services\Gyms\GymProvisioningService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Player lifecycle: account + profile + custom fields, status, coach assignment, bulk actions. */
class PlayerService
{
    public const PROFILE_FIELDS = [
        'experience_level_id', 'primary_goal_id', 'date_of_birth', 'gender', 'height_cm', 'weight_kg', 'status',
        'start_date', 'notes', 'emergency_contact_name', 'emergency_contact_phone', 'tags', 'preferences',
        'profile_visibility',
    ];

    public function __construct(
        private UserAccountService $accounts,
        private CustomFieldService $customFields,
        private GymProvisioningService $provisioning,
    ) {
    }

    /**
     * @param  array  $data  validated input; `custom_fields` may already be validated (`$customValidated`)
     */
    public function create(Gym $gym, array $data, ?array $customValidated = null): Player
    {
        app(\App\Services\Billing\PlanLimitService::class)->assertCanAdd($gym, 'players');
        $custom = $customValidated ?? $this->customFields->validate('player', $data['custom_fields'] ?? [], false, $gym->id);
        $coach = ! empty($data['coach_id']) ? Coach::withoutGymScope()->where('gym_id', $gym->id)->findOrFail($data['coach_id']) : null;
        if ($coach) {
            $this->assertCapacity($coach, null, (bool) ($data['force'] ?? false));
        }
        $invite = empty($data['password']) && ($data['send_invite'] ?? true);

        $player = DB::transaction(function () use ($gym, $data, $custom, $coach) {
            $user = $this->accounts->create($gym->id, $data, $this->defaultRole($gym));

            $player = new Player(array_intersect_key($data, array_flip(self::PROFILE_FIELDS)));
            $player->gym_id = $gym->id;
            $player->user_id = $user->id;
            $player->coach_id = $coach?->id;
            $player->status ??= 'active';
            $player->start_date ??= now()->toDateString();
            $player->save();
            $player->setRelation('user', $user);
            $this->customFields->save($player, $custom);

            return $player;
        });

        if ($invite) {
            DB::afterCommit(fn () => $this->accounts->sendInvitation($player->user));
        }

        return $player;
    }

    public function update(Player $player, array $data): Player
    {
        $custom = array_key_exists('custom_fields', $data)
            ? $this->customFields->validate('player', $data['custom_fields'], true, $player->gym_id)
            : [];

        DB::transaction(function () use ($player, $data, $custom) {
            $this->accounts->update($player->user, $data);
            $player->fill(array_intersect_key($data, array_flip(self::PROFILE_FIELDS)))->save();
            $this->customFields->save($player, $custom);
            if (array_key_exists('status', $data)) {
                $this->syncAccountStatus($player);
            }
        });

        return $player;
    }

    public function setStatus(Player $player, string $status): Player
    {
        DB::transaction(function () use ($player, $status) {
            $player->update(['status' => $status]);
            $this->syncAccountStatus($player);
        });

        return $player;
    }

    public function assignCoach(Player $player, ?Coach $coach, bool $force = false): Player
    {
        if ($coach && $coach->gym_id !== $player->gym_id) {
            throw ValidationException::withMessages(['coach_id' => [__('admin.coach_other_gym')]]);
        }
        if ($coach) {
            $this->assertCapacity($coach, $player, $force);
        }
        $previous = $player->coach_id;
        $player->update(['coach_id' => $coach?->id]);
        audit('player.coach_assigned', $player, ['previous_coach_id' => $previous, 'coach_id' => $coach?->id]);

        return $player;
    }

    public function delete(Player $player): void
    {
        DB::transaction(function () use ($player) {
            $this->accounts->suspend($player->user);
            $player->delete();
        });
    }

    public function restore(Player $player): Player
    {
        DB::transaction(function () use ($player) {
            $player->restore();
            if ($player->status === 'active') {
                $this->accounts->activate($player->user);
            }
        });

        return $player;
    }

    /**
     * @param  Collection<int, Player>  $players  (user relation loaded)
     * @return int affected rows
     */
    public function bulk(string $action, Collection $players, ?Coach $coach = null): int
    {
        if ($action === 'assign_coach' && $coach) {
            $incoming = $players->where('coach_id', '!=', $coach->id)->count();
            if ($coach->max_clients !== null && $this->assignedCount($coach) + $incoming > $coach->max_clients) {
                throw ValidationException::withMessages(['coach_id' => [__('admin.coach_at_capacity')]]);
            }
        }

        return DB::transaction(function () use ($action, $players, $coach) {
            foreach ($players as $player) {
                match ($action) {
                    'activate' => $this->setStatus($player, 'active'),
                    'suspend' => $this->setStatus($player, 'suspended'),
                    'assign_coach' => $this->assignCoach($player, $coach, true),
                    'delete' => $this->delete($player),
                };
            }
            audit("player.bulk_{$action}", null, ['ids' => $players->pluck('id')->all(), 'coach_id' => $coach?->id]);

            return $players->count();
        });
    }

    public function defaultRole(Gym $gym): Role
    {
        return $this->provisioning->roleFor($gym, 'general.default_player_role');
    }

    public function assignedCount(Coach $coach): int
    {
        return Player::withoutGymScope()->where('coach_id', $coach->id)->count();
    }

    private function assertCapacity(Coach $coach, ?Player $player, bool $force): void
    {
        if ($force || $coach->max_clients === null || ($player && $player->coach_id === $coach->id)) {
            return;
        }
        if ($this->assignedCount($coach) >= $coach->max_clients) {
            throw ValidationException::withMessages(['coach_id' => [__('admin.coach_at_capacity')]]);
        }
    }

    /** Suspended players cannot sign in; any other status keeps the account active. */
    private function syncAccountStatus(Player $player): void
    {
        $player->status === 'suspended'
            ? $this->accounts->suspend($player->user)
            : ($player->user->status === User::STATUS_SUSPENDED ? $this->accounts->activate($player->user) : null);
    }
}
