<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Api\ApiController;
use App\Http\Resources\AuthUserResource;
use App\Models\Gym;
use App\Models\Player;
use App\Models\User;
use App\Services\Media\MediaService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends ApiController
{
    public function __construct(private TenantContext $tenant)
    {
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
            'remember' => ['sometimes', 'boolean'],
            'device_name' => ['sometimes', 'string', 'max:100'],
        ]);

        $user = User::with('gym')->where('email', strtolower($data['email']))->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            audit('auth.login_failed', null, ['email' => $data['email']]);
            throw ValidationException::withMessages(['email' => [__('auth.failed')]]);
        }
        if (! $user->isActive()) {
            throw ValidationException::withMessages(['email' => [__('auth.account_suspended')]]);
        }
        if (! $user->is_super_admin && (! $user->gym || ! $user->gym->isOperational())) {
            throw ValidationException::withMessages(['email' => [__('auth.gym_suspended')]]);
        }

        $this->tenant->set($user->is_super_admin ? null : $user->gym_id);
        if ($user->is_super_admin) {
            $this->tenant->bypass();
        }

        $days = (int) settings()->get('security.token_ttl_days', 30, $user->gym_id);
        $expiresAt = ($data['remember'] ?? false) ? now()->addDays($days) : now()->addDay();
        $device = $data['device_name'] ?? ((string) $request->userAgent() ?: 'web');
        $token = $user->createToken(Str::limit($device, 100, ''), ['*'], $expiresAt);

        $user->forceFill(['last_login_at' => now(), 'last_login_ip' => $request->ip()])->saveQuietly();
        auth()->setUser($user);
        audit('auth.login', $user);
        $payload = (new AuthUserResource($user->load('coach', 'player')))->resolve($request);
        auth()->forgetUser(); // the token, not this request, carries the identity from now on

        return $this->success([
            'token' => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'user' => $payload,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return $this->success(new AuthUserResource($request->user()->load('gym', 'coach', 'player')));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();
        audit('auth.logout', $request->user());

        return $this->success(null, __('auth.logged_out'));
    }

    /** Self-registration as a player into a gym (when enabled for that gym). */
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'gym' => ['required', 'string', 'exists:gyms,slug'],
            'first_name' => ['required', 'string', 'max:80'],
            'last_name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:40'],
            'password' => ['required', 'confirmed', PasswordRule::min((int) settings('security.password_min_length', 8))->letters()->numbers()],
            'accept_terms' => ['accepted'],
        ]);

        $gym = Gym::where('slug', $data['gym'])->firstOrFail();
        if (! $gym->isOperational() || ! settings()->get('general.registration_enabled', true, $gym->id)) {
            return $this->error(__('auth.registration_disabled'), 403);
        }

        $this->tenant->set($gym->id);

        $user = DB::transaction(function () use ($data, $gym) {
            $user = User::create([
                'gym_id' => $gym->id,
                'first_name' => $data['first_name'],
                'last_name' => $data['last_name'],
                'email' => strtolower($data['email']),
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'],
                'locale' => $gym->locale,
                'timezone' => $gym->timezone,
            ]);
            $role = settings()->get('general.default_player_role', null, $gym->id);
            if ($role) {
                $user->assignRole($role);
            }
            Player::create([
                'gym_id' => $gym->id,
                'user_id' => $user->id,
                'status' => 'active',
                'start_date' => now()->toDateString(),
                'consented_at' => now(),
            ]);

            app(\App\Services\Privacy\ConsentService::class)->record($user, 'terms');

            return $user;
        });

        event(new Registered($user));
        $token = $user->createToken('web', ['*'], now()->addDay());
        auth()->setUser($user);
        $payload = (new AuthUserResource($user->fresh(['gym', 'coach', 'player'])))->resolve($request);
        auth()->forgetUser();

        return $this->created(['token' => $token->plainTextToken, 'user' => $payload]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink($request->only('email'));

        // Same response whether or not the account exists (no account enumeration).
        return $this->success(null, __('passwords.sent'));
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::min((int) settings('security.password_min_length', 8))->letters()->numbers()],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                $user->tokens()->delete();
                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => [__($status)]]);
        }

        return $this->success(null, __($status));
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'first_name' => ['sometimes', 'required', 'string', 'max:80'],
            'last_name' => ['sometimes', 'required', 'string', 'max:80'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'locale' => ['sometimes', 'nullable', 'string', 'exists:languages,code'],
            'timezone' => ['sometimes', 'nullable', 'timezone'],
            'theme_preference' => ['sometimes', 'in:light,dark,system'],
            'avatar' => MediaService::rules(['image']),
        ]);

        if ($request->hasFile('avatar')) {
            $data['avatar_path'] = app(MediaService::class)->storePublicImage($request->file('avatar'), 'avatars');
        }
        unset($data['avatar']);
        $user->update($data);

        return $this->success(new AuthUserResource($user->fresh(['gym', 'coach', 'player'])), __('api.updated'));
    }

    public function changePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => ['required', 'current_password:sanctum'],
            'password' => ['required', 'confirmed', 'different:current_password', PasswordRule::min((int) settings('security.password_min_length', 8))->letters()->numbers()],
        ]);

        $user = $request->user();
        $user->forceFill(['password' => $request->input('password')])->save();
        // Revoke every other session.
        $user->tokens()->where('id', '!=', $this->currentTokenId($request))->delete();
        audit('auth.password_changed', $user);

        return $this->success(null, __('auth.password_changed'));
    }

    public function sessions(Request $request): JsonResponse
    {
        $current = $this->currentTokenId($request);
        $sessions = $request->user()->tokens()
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->orderByDesc('last_used_at')->limit(50)->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'last_used_at' => $t->last_used_at?->toIso8601String(),
                'created_at' => $t->created_at?->toIso8601String(),
                'expires_at' => $t->expires_at?->toIso8601String(),
                'is_current' => $t->id === $current,
            ]);

        return $this->success($sessions);
    }

    public function revokeSession(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->tokens()->whereKey($id)->delete()) {
            return $this->error(__('api.not_found'), 404);
        }

        return $this->success(null, __('auth.session_revoked'));
    }

    public function revokeOtherSessions(Request $request): JsonResponse
    {
        $request->user()->tokens()->where('id', '!=', $this->currentTokenId($request))->delete();

        return $this->success(null, __('auth.session_revoked'));
    }

    private function currentTokenId(Request $request): int
    {
        $token = $request->user()->currentAccessToken();

        return $token instanceof PersonalAccessToken ? (int) $token->id : 0;
    }

    /** Signed link from the verification email; marks the address verified and redirects to the SPA. */
    public function verifyEmail(Request $request, int $id, string $hash)
    {
        $user = User::findOrFail($id);
        abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);
        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new \Illuminate\Auth\Events\Verified($user));
        }

        return redirect()->away(rtrim(config('app.frontend_url'), '/').'/login?verified=1');
    }

    public function resendVerification(Request $request): JsonResponse
    {
        if (! $request->user()->hasVerifiedEmail()) {
            $request->user()->sendEmailVerificationNotification();
        }

        return $this->success(null, __('passwords.sent'));
    }
}
