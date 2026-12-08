<?php

namespace App\Services\Admin;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Models\Role;
use App\Models\User;
use App\Services\Gyms\GymProvisioningService;
use App\Support\Admin\Translatable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Coach lifecycle: account + profile + role + custom fields, status, delete/restore. */
class CoachService
{
    public const PROFILE_FIELDS = [
        'certifications', 'years_experience', 'hire_date', 'is_public', 'accepts_new_clients', 'max_clients',
        'social_links', 'availability', 'status',
    ];

    public const TRANSLATABLE = ['bio', 'specialization'];

    public function __construct(
        private UserAccountService $accounts,
        private RoleService $roles,
        private CustomFieldService $customFields,
        private GymProvisioningService $provisioning,
    ) {
    }

    public function create(Gym $gym, array $data, User $actor): Coach
    {
        app(\App\Services\Billing\PlanLimitService::class)->assertCanAdd($gym, 'coaches');
        $role = $this->resolveRole($gym, $data['role_id'] ?? null);
        $this->roles->assertCanAssignRole($actor, $role);
        $custom = $this->customFields->validate('coach', $data['custom_fields'] ?? [], false, $gym->id);
        $invite = empty($data['password']) && ($data['send_invite'] ?? true);

        $coach = DB::transaction(function () use ($gym, $data, $role, $custom) {
            $user = $this->accounts->create($gym->id, $data, $role);

            $coach = new Coach(array_intersect_key($data, array_flip(self::PROFILE_FIELDS)));
            $coach->gym_id = $gym->id;
            $coach->user_id = $user->id;
            $coach->slug = $this->uniqueSlug($gym->id, $user->name);
            $coach->status ??= 'active';
            foreach (self::TRANSLATABLE as $attr) {
                if (array_key_exists($attr, $data)) {
                    Translatable::fill($coach, $attr, $data[$attr]);
                }
            }
            $coach->save();
            $coach->setRelation('user', $user);
            $this->customFields->save($coach, $custom);

            return $coach;
        });

        if ($invite) {
            DB::afterCommit(fn () => $this->accounts->sendInvitation($coach->user));
        }

        return $coach;
    }

    public function update(Coach $coach, array $data, User $actor): Coach
    {
        $role = null;
        if (! empty($data['role_id'])) {
            $role = $this->resolveRole($coach->gym, $data['role_id']);
            $this->roles->assertCanAssignRole($actor, $role);
        }
        $custom = array_key_exists('custom_fields', $data)
            ? $this->customFields->validate('coach', $data['custom_fields'], true, $coach->gym_id)
            : [];

        DB::transaction(function () use ($coach, $data, $role, $custom) {
            $this->accounts->update($coach->user, $data);
            if ($role) {
                $this->accounts->syncRole($coach->user, $role);
            }

            $coach->fill(array_intersect_key($data, array_flip(self::PROFILE_FIELDS)));
            foreach (self::TRANSLATABLE as $attr) {
                if (array_key_exists($attr, $data)) {
                    Translatable::fill($coach, $attr, $data[$attr]);
                }
            }
            $coach->save();
            $this->customFields->save($coach, $custom);

            if (array_key_exists('status', $data)) {
                $data['status'] === 'active' ? $this->accounts->activate($coach->user) : $this->accounts->suspend($coach->user);
            }
        });

        return $coach;
    }

    /** Suspending a coach also suspends the login account (tokens revoked). */
    public function setStatus(Coach $coach, string $status): Coach
    {
        DB::transaction(function () use ($coach, $status) {
            $coach->update(['status' => $status]);
            $status === 'active' ? $this->accounts->activate($coach->user) : $this->accounts->suspend($coach->user);
            audit("coach.{$status}", $coach);
        });

        return $coach;
    }

    /** Soft delete. Players are kept and simply unassigned (coach_id = null). */
    public function delete(Coach $coach): void
    {
        DB::transaction(function () use ($coach) {
            $playerIds = Player::withoutGymScope()->where('coach_id', $coach->id)->pluck('id');
            if ($playerIds->isNotEmpty()) {
                Player::withoutGymScope()->whereKey($playerIds)->update(['coach_id' => null]);
            }
            $this->accounts->suspend($coach->user);
            $coach->delete();
            audit('coach.players_unassigned', $coach, ['player_ids' => $playerIds->all()]);
        });
    }

    public function restore(Coach $coach): Coach
    {
        DB::transaction(function () use ($coach) {
            $coach->restore();
            $coach->update(['status' => 'active']);
            $this->accounts->activate($coach->user);
        });

        return $coach;
    }

    /** Role must belong to the gym; default from settings `general.default_coach_role`. */
    public function resolveRole(Gym $gym, ?int $roleId): Role
    {
        if ($roleId) {
            return Role::where('gym_id', $gym->id)->with('permissions')->findOrFail($roleId);
        }

        return $this->provisioning->roleFor($gym, 'general.default_coach_role')->load('permissions');
    }

    private function uniqueSlug(int $gymId, string $name): string
    {
        $base = Str::slug($name) ?: 'coach';
        $slug = $base;
        $i = 2;
        while (Coach::withoutGymScope()->withTrashed()->where('gym_id', $gymId)->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
