<?php

namespace App\Services\Admin;

use App\Models\Role;
use App\Models\User;
use App\Services\Media\MediaService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Login accounts behind coaches / players / staff: create, update, avatar, invitation,
 * suspension (with token revocation).
 */
class UserAccountService
{
    public const USER_FIELDS = ['first_name', 'last_name', 'email', 'phone', 'locale', 'timezone'];

    public function __construct(private MediaService $media)
    {
    }

    /**
     * Create a user in a gym. Without a password a random one is generated and (optionally)
     * an invitation (password reset link) is sent so the person sets their own.
     */
    public function create(int $gymId, array $data, ?Role $role = null): User
    {
        $user = new User(array_intersect_key($data, array_flip(self::USER_FIELDS)));
        $user->email = strtolower(trim($data['email']));
        $user->gym_id = $gymId;
        $user->password = $data['password'] ?? Str::password(20);
        $user->status = $data['user_status'] ?? User::STATUS_ACTIVE;
        $user->save();

        if (! empty($data['password'])) {
            // Admin-set password: the account is considered verified by the gym.
            $user->forceFill(['email_verified_at' => now()])->saveQuietly();
        }

        if ($role) {
            tenant()->runAs($gymId, fn () => $user->assignRole($role));
        }

        if (($data['avatar'] ?? null) instanceof UploadedFile) {
            $this->storeAvatar($user, $data['avatar']);
        }

        return $user;
    }

    public function update(User $user, array $data): User
    {
        $fields = array_intersect_key($data, array_flip(self::USER_FIELDS));
        if (isset($fields['email'])) {
            $fields['email'] = strtolower(trim($fields['email']));
        }
        $user->fill($fields);
        if (! empty($data['password'])) {
            $user->password = $data['password'];
        }
        $user->save();

        if (($data['avatar'] ?? null) instanceof UploadedFile) {
            $this->storeAvatar($user, $data['avatar']);
        }

        return $user;
    }

    public function storeAvatar(User $user, UploadedFile $file): User
    {
        $old = $user->avatar_path;
        $path = $this->media->storePublicImage($file, ($user->gym_id ? "gyms/{$user->gym_id}" : 'platform').'/avatars');
        $user->forceFill(['avatar_path' => $path])->save();
        if ($old && $old !== $path) {
            Storage::disk('public')->delete($old);
        }

        return $user;
    }

    /** Send a "set your password" link (Laravel password broker). Never throws. */
    public function sendInvitation(User $user): bool
    {
        try {
            $status = Password::broker()->sendResetLink(['email' => $user->email]);
            audit('user.invited', $user);

            return $status === Password::RESET_LINK_SENT;
        } catch (\Throwable $e) {
            Log::warning('Invitation failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);

            return false;
        }
    }

    public function suspend(User $user): void
    {
        $user->forceFill(['status' => User::STATUS_SUSPENDED])->save();
        $user->tokens()->delete();
    }

    public function activate(User $user): void
    {
        $user->forceFill(['status' => User::STATUS_ACTIVE])->save();
    }

    public function syncRole(User $user, Role $role): void
    {
        tenant()->runAs($user->gym_id, fn () => $user->syncRoles([$role]));
    }
}
